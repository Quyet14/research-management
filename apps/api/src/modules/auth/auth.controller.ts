import { Body, ConflictException, Controller, Get, HttpCode, Post, Query, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { z } from 'zod';
import { User } from '@prisma/client';
import { verify } from '@node-rs/argon2';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { AuthService, Tokens } from './auth.service';
import { AuditService } from '../../common/audit.service';
import { EmailGatewayService } from './email-gateway.service';
import { CurrentUser, Public } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { ZodPipe } from '../../common/zod.pipe';
import { PrismaService } from '../../common/prisma.service';
import { ActiveGrant, can, PERMISSION_CODES } from '../../common/permissions';
import { env } from '../../config/env';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const LoginDto = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });
const ChangeInitialPasswordDto = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(128),
}).refine((value) => value.currentPassword !== value.newPassword, {
  path: ['newPassword'], message: 'Mật khẩu mới phải khác mật khẩu khởi tạo',
});
const VerifyOtpDto = z.object({ challengeId: z.string().uuid(), otp: z.string().regex(/^\d{6}$/) });
const ResendOtpDto = z.object({ challengeId: z.string().uuid() });
const RecoveryRequestDto = z.object({ email: z.string().trim().email().max(254) });
const RecoveryConfirmDto = z.object({
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/),
  newPassword: z.string().min(12).max(128),
});
const EmailChangeRequestDto = z.object({ newEmail: z.string().trim().email().max(254) });
const EmailChangeConfirmDto = z.object({ requestId: z.string().uuid(), otp: z.string().regex(/^\d{6}$/) });
const MfaVerifyDto = z.object({ challengeId: z.string().uuid(), code: z.string().regex(/^\d{6}$/) });

const cookieBase = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'lax' as const };
const setCookies = (res: Response, t: Tokens) => {
  res.cookie('at', t.accessToken, { ...cookieBase, path: '/', maxAge: env.ACCESS_TTL_SECONDS * 1000 });
  // refresh token chỉ được gửi tới endpoint auth
  res.cookie('rt', t.refreshToken, { ...cookieBase, path: '/api/v1/auth', maxAge: Math.min(env.REFRESH_TTL_DAYS * 86_400_000, env.SESSION_MAX_HOURS * 3_600_000) });
};
const clearCookies = (res: Response) => {
  res.clearCookie('at', { ...cookieBase, path: '/' });
  res.clearCookie('rt', { ...cookieBase, path: '/api/v1/auth' });
};
const meta = (req: Request) => ({ ip: req.ip, userAgent: req.headers['user-agent'] });

const base32Encode = (bytes: Buffer) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  let output = '';
  for (let i = 0; i < bits.length; i += 5) output += alphabet[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return output;
};
const base32Decode = (value: string) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of value.replace(/=|\\s/g, '').toUpperCase()) {
    const index = alphabet.indexOf(char);
    if (index < 0) continue;
    bits += index.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
};
const encryptSecret = (secret: Buffer) => {
  const key = createHash('sha256').update(env.JWT_SECRET).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const cipherText = Buffer.concat([cipher.update(secret), cipher.final()]);
  return { cipherText: cipherText.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64') };
};
const decryptSecret = (cipherText: string, iv: string, tag: string) => {
  const key = createHash('sha256').update(env.JWT_SECRET).digest();
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(cipherText, 'base64')), decipher.final()]);
};
const totp = (secret: Buffer, timestamp = Date.now()) => {
  const counter = Math.floor(timestamp / 30_000);
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', secret).update(buffer).digest();
  const offset = digest[digest.length - 1] & 0xf;
  const binary = ((digest[offset] & 0x7f) << 24) | ((digest[offset + 1] & 0xff) << 16) | ((digest[offset + 2] & 0xff) << 8) | (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
};
const publicUser = (u: Pick<User, 'id' | 'email' | 'fullName' | 'role' | 'orgUnitId' | 'mustChangePassword'>, grants: ActiveGrant[] = []) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  role: u.role,
  orgUnitId: u.orgUnitId,
  mustChangePassword: u.mustChangePassword,
  canCreateProject: can(u.role, 'project.create', grants),
  canReadAllProjects: can(u.role, 'project.read_all', grants),
  permissions: PERMISSION_CODES.filter((permission) => can(u.role, permission, grants)),
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly email: EmailGatewayService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body(new ZodPipe(LoginDto)) dto: z.infer<typeof LoginDto>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto.email, dto.password, meta(req));
    if ('tokens' in result) {
      setCookies(res, result.tokens);
      return { user: publicUser(result.user) };
    }
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body(new ZodPipe(VerifyOtpDto)) dto: z.infer<typeof VerifyOtpDto>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.verifyOtp(dto.challengeId, dto.otp, meta(req));
    if (result.tokens && result.user) {
      setCookies(res, result.tokens);
      return { user: publicUser(result.user) };
    }
    return { challenge: result.challenge };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/resend')
  @HttpCode(200)
  resendOtp(@Body(new ZodPipe(ResendOtpDto)) dto: z.infer<typeof ResendOtpDto>, @Req() req: Request) {
    return this.auth.resendOtp(dto.challengeId, meta(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('mfa/verify')
  @HttpCode(200)
  async mfaVerify(@Body(new ZodPipe(MfaVerifyDto)) dto: z.infer<typeof MfaVerifyDto>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const challenge = await this.prisma.authChallenge.findUnique({ where: { id: dto.challengeId }, include: { user: true } });
    const now = new Date();
    if (!challenge || challenge.purpose !== 'STRONG_MFA' || challenge.state !== 'OTP_SENT' || challenge.expiresAt <= now || !challenge.user.isActive) {
      throw new ConflictException({ error_code: 'STRONG_MFA_INVALID', message: 'Phiên xác thực MFA mạnh không hợp lệ hoặc đã hết hạn' });
    }
    const enrollment = await this.prisma.strongMfaEnrollment.findFirst({
      where: { userId: challenge.userId, provider: 'TOTP', verifiedAt: { not: null }, revokedAt: null },
    });
    if (!enrollment) throw new ConflictException({ error_code: 'STRONG_MFA_NOT_ENROLLED', message: 'Tài khoản chưa đăng ký MFA mạnh' });
    const secret = decryptSecret(enrollment.secretCipher, enrollment.secretIv, enrollment.secretTag);
    const valid = [totp(secret), totp(secret, Date.now() - 30_000), totp(secret, Date.now() + 30_000)].includes(dto.code);
    if (!valid) {
      await this.prisma.authChallenge.update({ where: { id: dto.challengeId }, data: { attemptCount: { increment: 1 } } });
      throw new ConflictException({ error_code: 'MFA_CODE_INVALID', message: 'Mã MFA không hợp lệ' });
    }
    const claimed = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.authChallenge.updateMany({ where: { id: dto.challengeId, state: 'OTP_SENT', expiresAt: { gt: now } }, data: { state: 'CONSUMED', consumedAt: now } });
      return changed.count === 1;
    });
    if (!claimed) throw new ConflictException({ error_code: 'STRONG_MFA_INVALID', message: 'Phiên xác thực MFA đã được sử dụng' });
    const tokens = await this.auth.startSessionPublic(challenge.user, randomUUID(), meta(req));
    setCookies(res, tokens);
    await this.audit.log({ actorId: challenge.userId, action: 'auth.strong_mfa_verified', entityType: 'User', entityId: challenge.userId, ip: req.ip }, undefined);
    return { user: publicUser(challenge.user) };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { user, tokens } = await this.auth.refresh(req.cookies?.rt, meta(req));
      setCookies(res, tokens);
      return { user: publicUser(user) };
    } catch (e) {
      clearCookies(res);
      throw e;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.rt);
    clearCookies(res);
  }

  @Get('me')
  async me(@CurrentUser() u: AuthUser) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    return { user: publicUser(user, u.grants) };
  }

  @Post('password/change-initial')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changeInitialPassword(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodPipe(ChangeInitialPasswordDto)) dto: z.infer<typeof ChangeInitialPasswordDto>,
    @Req() req: Request,
  ) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    if (dto.newPassword.length < (policy?.passwordMinLength ?? 12)) {
      throw new ConflictException({ error_code: 'PASSWORD_TOO_SHORT', message: `Mật khẩu mới tối thiểu ${(policy?.passwordMinLength ?? 12)} ký tự` });
    }
    if (!user.mustChangePassword) throw new ConflictException('Tài khoản không còn yêu cầu đổi mật khẩu khởi tạo');
    const now = new Date();
    const expiresAt = policy?.initialPasswordTtlSeconds
      ? new Date(user.createdAt.getTime() + policy.initialPasswordTtlSeconds * 1000)
      : user.initialPasswordExpiresAt;
    if (expiresAt && expiresAt <= now) {
      throw new ConflictException({ error_code: 'INITIAL_PASSWORD_EXPIRED', message: 'Mật khẩu khởi tạo đã hết hạn. Hãy yêu cầu cấp lại qua email xác minh.' });
    }
    if (!await verify(user.passwordHash, dto.currentPassword).catch(() => false)) {
      throw new ConflictException({ error_code: 'INITIAL_PASSWORD_INVALID', message: 'Mật khẩu khởi tạo không chính xác' });
    }
    const passwordHash = await AuthService.hashPassword(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.user.updateMany({
        where: {
          id: user.id, mustChangePassword: true,
          OR: [{ initialPasswordExpiresAt: null }, { initialPasswordExpiresAt: { gt: now } }],
        },
        data: { passwordHash, mustChangePassword: false, initialPasswordExpiresAt: null, failedLogins: 0, lockedUntil: null },
      });
      if (!changed.count) throw new ConflictException('Mật khẩu khởi tạo vừa hết hạn hoặc đã được đổi');
      await tx.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } });
      await this.audit.log({ actorId: user.id, action: 'auth.initial_password.change', entityType: 'User', entityId: user.id, ip: req.ip }, tx);
    });
    return { changed: true, requiresLogin: true };
  }

  @Public()
  @Get('oidc/status')
  oidcStatus() {
    return {
      configured: !!(env.OIDC_ISSUER_URL && env.OIDC_CLIENT_ID && env.OIDC_REDIRECT_URI),
      message: env.OIDC_ISSUER_URL && env.OIDC_CLIENT_ID && env.OIDC_REDIRECT_URI
        ? 'SSO/IdP đã được cấu hình.'
        : 'SSO/IdP chưa được cấu hình. Hãy dùng tài khoản nội bộ.',
    };
  }

  @Public()
  @Get('email/status')
  emailStatus() {
    return {
      configured: !!env.EMAIL_GATEWAY_URL,
      message: env.EMAIL_GATEWAY_URL
        ? 'Khôi phục và thông báo bằng email đã sẵn sàng.'
        : 'Khôi phục qua email đang tạm khóa vì dịch vụ email chưa cấu hình.',
    };
  }

  @Public()
  @Get('oidc/start')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async oidcStart() {
    if (!env.OIDC_ISSUER_URL || !env.OIDC_CLIENT_ID || !env.OIDC_REDIRECT_URI) {
      throw new ConflictException({ error_code: 'OIDC_NOT_CONFIGURED', message: 'SSO/OIDC chưa được cấu hình cho hệ thống' });
    }
    const issuer = env.OIDC_ISSUER_URL.replace(/\/$/, '');
    const discoveryResponse = await fetch(`${issuer}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(10_000) });
    if (!discoveryResponse.ok) throw new ConflictException({ error_code: 'OIDC_DISCOVERY_FAILED', message: 'Không kết nối được nhà cung cấp danh tính' });
    const discovery = await discoveryResponse.json() as { authorization_endpoint?: string; token_endpoint?: string; jwks_uri?: string };
    if (!discovery.authorization_endpoint || !discovery.token_endpoint || !discovery.jwks_uri) {
      throw new ConflictException({ error_code: 'OIDC_DISCOVERY_INVALID', message: 'Cấu hình SSO không đầy đủ' });
    }
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    const stateHash = createHash('sha256').update(state).digest('hex');
    const nonceHash = createHash('sha256').update(nonce).digest('hex');
    await this.prisma.oidcLoginRequest.create({
      data: {
        issuer,
        stateHash,
        nonceHash,
        nonce,
        codeVerifier,
        codeVerifierHash: createHash('sha256').update(codeVerifier).digest('hex'),
        redirectUri: env.OIDC_REDIRECT_URI,
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });
    const authorize = new URL(discovery.authorization_endpoint);
    authorize.searchParams.set('response_type', 'code');
    authorize.searchParams.set('client_id', env.OIDC_CLIENT_ID);
    authorize.searchParams.set('redirect_uri', env.OIDC_REDIRECT_URI);
    authorize.searchParams.set('scope', env.OIDC_SCOPES);
    authorize.searchParams.set('state', state);
    authorize.searchParams.set('nonce', nonce);
    authorize.searchParams.set('code_challenge', codeChallenge);
    authorize.searchParams.set('code_challenge_method', 'S256');
    return { authorizeUrl: authorize.toString() };
  }

  @Public()
  @Get('oidc/callback')
  async oidcCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (!code || !state || !env.OIDC_ISSUER_URL || !env.OIDC_CLIENT_ID || !env.OIDC_REDIRECT_URI) {
      throw new ConflictException({ error_code: 'OIDC_CALLBACK_INVALID', message: 'Phản hồi SSO không hợp lệ' });
    }
    const stateHash = createHash('sha256').update(state).digest('hex');
    const request = await this.prisma.oidcLoginRequest.findUnique({ where: { stateHash } });
    if (!request || request.consumedAt || request.expiresAt <= new Date()) {
      throw new ConflictException({ error_code: 'OIDC_STATE_INVALID', message: 'Phiên đăng nhập SSO đã hết hạn hoặc đã được sử dụng' });
    }
    const issuer = env.OIDC_ISSUER_URL.replace(/\/$/, '');
    const discoveryResponse = await fetch(`${issuer}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(10_000) });
    if (!discoveryResponse.ok) throw new ConflictException({ error_code: 'OIDC_DISCOVERY_FAILED', message: 'Không kết nối được nhà cung cấp danh tính' });
    const discovery = await discoveryResponse.json() as { token_endpoint?: string; jwks_uri?: string };
    if (!discovery.token_endpoint || !discovery.jwks_uri) throw new ConflictException({ error_code: 'OIDC_DISCOVERY_INVALID', message: 'Cấu hình SSO không đầy đủ' });
    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.OIDC_REDIRECT_URI,
      client_id: env.OIDC_CLIENT_ID,
      code_verifier: request.codeVerifier,
    });
    if (env.OIDC_CLIENT_SECRET) tokenBody.set('client_secret', env.OIDC_CLIENT_SECRET);
    const tokenResponse = await fetch(discovery.token_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: tokenBody,
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenResponse.ok) throw new ConflictException({ error_code: 'OIDC_TOKEN_FAILED', message: 'Không đổi được mã đăng nhập SSO lấy token' });
    const token = await tokenResponse.json() as { id_token?: string };
    if (!token.id_token) throw new ConflictException({ error_code: 'OIDC_TOKEN_INVALID', message: 'Nhà cung cấp danh tính không trả ID token' });
    const verified = await jwtVerify(token.id_token, createRemoteJWKSet(new URL(discovery.jwks_uri)), {
      issuer,
      audience: env.OIDC_CLIENT_ID,
    });
    const payload = verified.payload;
    if (typeof payload.nonce !== 'string' || createHash('sha256').update(payload.nonce).digest('hex') !== request.nonceHash) {
      throw new ConflictException({ error_code: 'OIDC_NONCE_INVALID', message: 'Nonce SSO không hợp lệ' });
    }
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (!email) throw new ConflictException({ error_code: 'OIDC_EMAIL_REQUIRED', message: 'SSO không trả email để định danh tài khoản' });
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) throw new ConflictException({ error_code: 'OIDC_ACCOUNT_NOT_LINKED', message: 'Email SSO chưa được liên kết với tài khoản đang hoạt động' });
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const privileged = ['ADMIN_TECH', 'MANAGER', 'OFFICER_NCKH', 'UNIT_HEAD'].includes(user.role);
    if (policy?.strongMfaRequired && privileged) {
      const mfa = await this.prisma.strongMfaEnrollment.findFirst({
        where: { userId: user.id, verifiedAt: { not: null }, revokedAt: null },
        select: { id: true },
      });
      if (!mfa) throw new ConflictException({ error_code: 'STRONG_MFA_NOT_ENROLLED', message: 'Vai trò đặc quyền cần MFA mạnh sau khi đăng nhập SSO' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.oidcLoginRequest.update({ where: { id: request.id }, data: { consumedAt: new Date(), nonce: '', codeVerifier: '' } });
      await tx.accountLifecycleEvent.create({ data: { userId: user.id, actorId: user.id, action: 'auth.oidc.login', ip: req.ip } });
      await this.audit.log({ actorId: user.id, action: 'auth.oidc.login', entityType: 'User', entityId: user.id, ip: req.ip }, tx);
    });
    const tokens = await this.auth.startSessionPublic(user, randomUUID(), meta(req));
    setCookies(res, tokens);
    const landing = user.role === 'LEARNER' ? '/training' : user.role === 'ADMIN_TECH' ? '/admin' : '/projects';
    res.redirect(`${env.WEB_ORIGIN}${landing}`);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('recovery/request')
  @HttpCode(200)
  async recoveryRequest(@Body(new ZodPipe(RecoveryRequestDto)) dto: z.infer<typeof RecoveryRequestDto>, @Req() req: Request) {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return { accepted: true };
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const ttl = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const expiresAt = new Date(Date.now() + ttl * 1000);
    const id = randomUUID();
    await this.prisma.$transaction(async (tx) => {
      await tx.authChallenge.updateMany({ where: { userId: user.id, purpose: 'RECOVERY', state: 'OTP_SENT' }, data: { state: 'CANCELLED' } });
      await tx.authChallenge.create({
        data: { id, userId: user.id, purpose: 'RECOVERY', codeMac: createHmac('sha256', env.JWT_SECRET).update(`${id}:${otp}`).digest('hex'), expiresAt },
      });
      await tx.accountLifecycleEvent.create({ data: { userId: user.id, action: 'password.recovery.requested', ip: req.ip } });
    });
    await this.email.send(email, 'Khôi phục mật khẩu – NCKH Portal', `Mã khôi phục của bạn là ${otp}. Mã có hiệu lực trong ${Math.ceil(ttl / 60)} phút.`);
    return { accepted: true, challengeId: id };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('recovery/confirm')
  @HttpCode(200)
  async recoveryConfirm(@Body(new ZodPipe(RecoveryConfirmDto)) dto: z.infer<typeof RecoveryConfirmDto>, @Req() req: Request) {
    const challenge = await this.prisma.authChallenge.findUnique({ where: { id: dto.challengeId }, include: { user: true } });
    if (!challenge || challenge.purpose !== 'RECOVERY' || challenge.state !== 'OTP_SENT' || challenge.expiresAt <= new Date()) {
      throw new ConflictException({ error_code: 'RECOVERY_CODE_INVALID', message: 'Mã khôi phục không hợp lệ hoặc đã hết hạn' });
    }
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const maxAttempts = policy?.otpMaxAttempts ?? env.OTP_MAX_ATTEMPTS;
    if (challenge.attemptCount >= maxAttempts) {
      await this.prisma.authChallenge.update({ where: { id: dto.challengeId }, data: { state: 'LOCKED' } });
      throw new ConflictException({ error_code: 'RECOVERY_CODE_LOCKED', message: 'Đã vượt số lần thử; yêu cầu khôi phục này đã bị khóa' });
    }
    const candidate = createHmac('sha256', env.JWT_SECRET).update(`${dto.challengeId}:${dto.otp}`).digest('hex');
    const candidateBytes = Buffer.from(candidate, 'hex');
    const expectedBytes = Buffer.from(challenge.codeMac, 'hex');
    const recoveryMatch = candidateBytes.length === expectedBytes.length && timingSafeEqual(candidateBytes, expectedBytes);
    if (!recoveryMatch) {
      const nextAttempts = challenge.attemptCount + 1;
      await this.prisma.authChallenge.update({
        where: { id: dto.challengeId },
        data: nextAttempts >= maxAttempts
          ? { attemptCount: nextAttempts, state: 'LOCKED' }
          : { attemptCount: nextAttempts },
      });
      throw new ConflictException({ error_code: 'RECOVERY_CODE_INVALID', message: 'Mã khôi phục không đúng' });
    }
    const passwordHash = await AuthService.hashPassword(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.authChallenge.update({ where: { id: dto.challengeId }, data: { state: 'CONSUMED', consumedAt: new Date() } });
      await tx.user.update({ where: { id: challenge.userId }, data: { passwordHash, mustChangePassword: false, initialPasswordExpiresAt: null, failedLogins: 0, lockedUntil: null } });
      await tx.session.updateMany({ where: { userId: challenge.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.accountLifecycleEvent.create({ data: { userId: challenge.userId, actorId: challenge.userId, action: 'password.recovery.completed', ip: req.ip } });
      await this.audit.log({ actorId: challenge.userId, action: 'auth.password.recovery_completed', entityType: 'User', entityId: challenge.userId, ip: req.ip }, tx);
    });
    return { changed: true };
  }

  @Post('email/change-request')
  @HttpCode(200)
  async emailChangeRequest(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(EmailChangeRequestDto)) dto: z.infer<typeof EmailChangeRequestDto>, @Req() req: Request) {
    const targetEmail = dto.newEmail.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email: targetEmail } })) {
      throw new ConflictException({ error_code: 'EMAIL_TAKEN', message: 'Email đã được sử dụng' });
    }
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const ttl = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const expiresAt = new Date(Date.now() + ttl * 1000);
    const requestId = randomUUID();
    await this.prisma.$transaction(async (tx) => {
      await tx.emailChangeRequest.deleteMany({ where: { userId: actor.id } });
      await tx.emailChangeRequest.create({
        data: { id: requestId, userId: actor.id, targetEmail, codeMac: createHmac('sha256', env.JWT_SECRET).update(`${requestId}:${otp}`).digest('hex'), expiresAt },
      });
      await tx.accountLifecycleEvent.create({ data: { userId: actor.id, actorId: actor.id, action: 'email.change.requested', toValue: targetEmail, ip: req.ip } });
    });
    await this.email.send(targetEmail, 'Xác nhận đổi email – NCKH Portal', `Mã xác nhận đổi email của bạn là ${otp}. Mã có hiệu lực trong ${Math.ceil(ttl / 60)} phút.`);
    return { requestId, expiresAt };
  }

  @Post('email/change-confirm')
  @HttpCode(200)
  async emailChangeConfirm(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(EmailChangeConfirmDto)) dto: z.infer<typeof EmailChangeConfirmDto>, @Req() req: Request) {
    const request = await this.prisma.emailChangeRequest.findUnique({ where: { id: dto.requestId } });
    if (!request || request.userId !== actor.id || request.consumedAt || request.expiresAt <= new Date()) {
      throw new ConflictException({ error_code: 'EMAIL_CHANGE_INVALID', message: 'Yêu cầu đổi email không hợp lệ hoặc đã hết hạn' });
    }
    const candidate = createHmac('sha256', env.JWT_SECRET).update(`${dto.requestId}:${dto.otp}`).digest('hex');
    if (!timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(request.codeMac, 'hex'))) {
      await this.prisma.emailChangeRequest.update({ where: { id: request.id }, data: { attemptCount: { increment: 1 } } });
      throw new ConflictException({ error_code: 'EMAIL_CHANGE_INVALID', message: 'Mã xác nhận không đúng' });
    }
    await this.prisma.$transaction(async (tx) => {
      const before = await tx.user.findUniqueOrThrow({ where: { id: actor.id }, select: { email: true } });
      await tx.user.update({ where: { id: actor.id }, data: { email: request.targetEmail, emailVerifiedAt: new Date() } });
      await tx.emailChangeRequest.update({ where: { id: request.id }, data: { consumedAt: new Date() } });
      await tx.session.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.accountLifecycleEvent.create({ data: { userId: actor.id, actorId: actor.id, action: 'email.change.completed', fromValue: before.email, toValue: request.targetEmail, ip: req.ip } });
      await this.audit.log({ actorId: actor.id, action: 'auth.email.change_completed', entityType: 'User', entityId: actor.id, meta: { to: request.targetEmail }, ip: req.ip }, tx);
    });
    return { changed: true, requiresLogin: true };
  }

  @Get('mfa/status')
  async mfaStatus(@CurrentUser() actor: AuthUser) {
    const enrollment = await this.prisma.strongMfaEnrollment.findFirst({
      where: { userId: actor.id, revokedAt: null, verifiedAt: { not: null } },
      select: { id: true, provider: true, verifiedAt: true, createdAt: true },
    });
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    return { enrolled: !!enrollment, enrollment, required: policy?.strongMfaRequired ?? false };
  }

  @Post('mfa/enroll')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async mfaEnroll(@CurrentUser() actor: AuthUser) {
    await this.prisma.strongMfaEnrollment.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: new Date() } });
    const secret = randomBytes(20);
    const encrypted = encryptSecret(secret);
    const enrollment = await this.prisma.strongMfaEnrollment.create({
      data: { userId: actor.id, provider: 'TOTP', secretCipher: encrypted.cipherText, secretIv: encrypted.iv, secretTag: encrypted.tag },
    });
    await this.prisma.accountLifecycleEvent.create({ data: { userId: actor.id, actorId: actor.id, action: 'mfa.enrollment.started' } });
    const label = encodeURIComponent(`NCKH:${actor.id}`);
    return { enrollmentId: enrollment.id, secret: base32Encode(secret), otpauthUri: `otpauth://totp/${label}?secret=${base32Encode(secret)}&issuer=NCKH%20Portal&digits=6&period=30` };
  }

  @Post('mfa/enroll/verify')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async mfaEnrollVerify(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(MfaVerifyDto)) dto: z.infer<typeof MfaVerifyDto>) {
    const enrollment = await this.prisma.strongMfaEnrollment.findFirst({ where: { id: dto.challengeId, userId: actor.id, revokedAt: null, verifiedAt: null } });
    if (!enrollment) throw new ConflictException({ error_code: 'MFA_ENROLLMENT_INVALID', message: 'Phiên đăng ký MFA không hợp lệ' });
    const secret = decryptSecret(enrollment.secretCipher, enrollment.secretIv, enrollment.secretTag);
    if (![totp(secret), totp(secret, Date.now() - 30_000), totp(secret, Date.now() + 30_000)].includes(dto.code)) {
      throw new ConflictException({ error_code: 'MFA_CODE_INVALID', message: 'Mã TOTP không hợp lệ' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.strongMfaEnrollment.update({ where: { id: enrollment.id }, data: { verifiedAt: new Date() } });
      await tx.accountLifecycleEvent.create({ data: { userId: actor.id, actorId: actor.id, action: 'mfa.enrollment.verified' } });
      await this.audit.log({ actorId: actor.id, action: 'auth.mfa.enrolled', entityType: 'StrongMfaEnrollment', entityId: enrollment.id }, tx);
    });
    return { enrolled: true };
  }

  @Post('mfa/revoke')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async mfaRevoke(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(z.object({ reason: z.string().trim().min(3).max(2000) }))) dto: { reason: string }) {
    await this.prisma.$transaction(async (tx) => {
      await tx.strongMfaEnrollment.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.accountLifecycleEvent.create({ data: { userId: actor.id, actorId: actor.id, action: 'mfa.revoked', reason: dto.reason } });
      await tx.session.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: new Date() } });
      await this.audit.log({ actorId: actor.id, action: 'auth.mfa.revoked', entityType: 'User', entityId: actor.id, meta: { reason: dto.reason } }, tx);
    });
    return { revoked: true };
  }
}
