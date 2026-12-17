import { ForbiddenException, Injectable, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { hash, verify } from '@node-rs/argon2';
import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { env } from '../../config/env';
import { EmailGatewayService } from './email-gateway.service';

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
export interface Tokens {
  accessToken: string;
  refreshToken: string;
}
export interface ClientMeta {
  ip?: string;
  userAgent?: string;
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const invalid = () => new UnauthorizedException({ error_code: 'INVALID_CREDENTIALS', message: 'Email hoặc mật khẩu không đúng' });
const invalidOtp = () => new UnauthorizedException({ error_code: 'OTP_INVALID', message: 'Mã xác thực không hợp lệ hoặc đã hết hạn' });
type OtpPurpose = 'LOGIN' | 'VERIFY_EMAIL';

@Injectable()
export class AuthService {
  // Hash giả (thật) để thời gian phản hồi không lộ email có tồn tại hay không.
  private readonly dummyHash = AuthService.hashPassword(randomUUID());

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly email: EmailGatewayService,
  ) {}

  static hashPassword(password: string) {
    return hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
  }

  async login(emailRaw: string, password: string, meta: ClientMeta): Promise<
    | { user: User; tokens: Tokens }
    | { challenge: { id: string; nextStep: 'EMAIL_OTP' | 'VERIFY_EMAIL'; maskedEmail: string; expiresAt: Date; resendAfter: Date } }
  > {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      await verify(await this.dummyHash, password).catch(() => false);
      throw invalid();
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException(
        { error_code: 'ACCOUNT_LOCKED', message: 'Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau ít phút.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const ok = await verify(user.passwordHash, password).catch(() => false);
    if (!ok) {
      const failed = user.failedLogins + 1;
      await this.prisma.user.update({
        where: { id: user.id },
        data: failed >= MAX_FAILED
          ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
          : { failedLogins: failed },
      });
      await this.audit.log({ actorId: user.id, action: 'auth.login_failed', entityType: 'User', entityId: user.id, ip: meta.ip });
      throw invalid();
    }
    this.assertInitialPasswordValid(user);

    if (user.failedLogins > 0 || user.lockedUntil) {
      await this.prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
    }
    if (!env.EMAIL_OTP_ENABLED) {
      const tokens = await this.startSessionPublic(user, randomUUID(), meta);
      await this.audit.log({ actorId: user.id, action: 'auth.login', entityType: 'User', entityId: user.id, meta: { emailOtpDisabled: true }, ip: meta.ip });
      return { user, tokens };
    }
    const purpose: OtpPurpose = user.emailVerifiedAt ? 'LOGIN' : 'VERIFY_EMAIL';
    const challenge = await this.createOtp(user, purpose, meta);
    await this.audit.log({ actorId: user.id, action: 'auth.otp_challenge_created', entityType: 'User', entityId: user.id, meta: { purpose }, ip: meta.ip });
    return { challenge: { ...challenge, nextStep: purpose === 'LOGIN' ? 'EMAIL_OTP' : 'VERIFY_EMAIL', maskedEmail: this.maskEmail(user.email) } };
  }

  async resendOtp(id: string, meta: ClientMeta) {
    const challenge = await this.prisma.authChallenge.findUnique({ where: { id }, include: { user: true } });
    const now = new Date();
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const resendSeconds = policy?.otpResendSeconds ?? env.OTP_RESEND_SECONDS;
    const maxResends = policy?.otpMaxResends ?? env.OTP_MAX_RESENDS;
    const windowMinutes = policy?.otpWindowMinutes ?? env.OTP_WINDOW_MINUTES;
    const ttlSeconds = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    if (!challenge || (challenge.purpose !== 'LOGIN' && challenge.purpose !== 'VERIFY_EMAIL') || challenge.state !== 'OTP_SENT' || challenge.expiresAt <= now || !challenge.user.isActive) throw invalidOtp();
    const resendAfter = new Date(challenge.lastSentAt.getTime() + resendSeconds * 1000);
    if (resendAfter > now) throw new HttpException({ error_code: 'OTP_RESEND_WAIT', message: 'Vui lòng chờ trước khi gửi mã mới', retry_after: resendAfter.toISOString() }, HttpStatus.TOO_MANY_REQUESTS);
    if (challenge.resendCount >= maxResends - 1 || await this.countOtpSends(challenge.userId, challenge.purpose, new Date(now.getTime() - windowMinutes * 60_000)) >= maxResends) {
      throw new HttpException({ error_code: 'OTP_RESEND_LIMIT', message: 'Đã vượt số lần gửi mã cho phép' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    const code = this.newOtp();
    const updated = await this.prisma.authChallenge.updateMany({
      where: { id, state: 'OTP_SENT', resendCount: challenge.resendCount, lastSentAt: challenge.lastSentAt },
      data: { codeMac: this.otpMac(id, code), expiresAt: new Date(now.getTime() + ttlSeconds * 1000), lastSentAt: now, resendCount: { increment: 1 } },
    });
    if (updated.count !== 1) throw invalidOtp();
    try {
      await this.sendOtp(challenge.user.email, code);
    } catch (error) {
      await this.prisma.authChallenge.updateMany({ where: { id, state: 'OTP_SENT' }, data: { state: 'DELIVERY_FAILED' } });
      throw error;
    }
    await this.audit.log({ actorId: challenge.userId, action: 'auth.otp_resent', entityType: 'AuthChallenge', entityId: id, meta: { purpose: challenge.purpose }, ip: meta.ip });
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
    return { expiresAt, resendAfter: new Date(now.getTime() + resendSeconds * 1000) };
  }

  async verifyOtp(id: string, code: string, meta: ClientMeta): Promise<{ user?: User; tokens?: Tokens; challenge?: { id: string; nextStep: 'EMAIL_OTP' | 'STRONG_MFA'; maskedEmail: string; expiresAt: Date; resendAfter: Date } }> {
    const challenge = await this.prisma.authChallenge.findUnique({ where: { id }, include: { user: true } });
    const now = new Date();
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const maxAttempts = policy?.otpMaxAttempts ?? env.OTP_MAX_ATTEMPTS;
    const ttlSeconds = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    if (!challenge || challenge.state !== 'OTP_SENT' || challenge.expiresAt <= now || !challenge.user.isActive) {
      if (challenge?.state === 'OTP_SENT' && challenge.expiresAt <= now) await this.prisma.authChallenge.updateMany({ where: { id, state: 'OTP_SENT' }, data: { state: 'EXPIRED' } });
      throw invalidOtp();
    }
    const candidate = Buffer.from(this.otpMac(id, code), 'hex');
    const expected = Buffer.from(challenge.codeMac, 'hex');
    const match = candidate.length === expected.length && timingSafeEqual(candidate, expected);
    if (!match) {
      const attempts = challenge.attemptCount + 1;
      const claimed = await this.prisma.authChallenge.updateMany({ where: { id, state: 'OTP_SENT', attemptCount: challenge.attemptCount }, data: { attemptCount: attempts, ...(attempts >= maxAttempts ? { state: 'LOCKED' as const } : {}) } });
      if (claimed.count !== 1) throw invalidOtp();
      await this.audit.log({ actorId: challenge.userId, action: 'auth.otp_failed', entityType: 'AuthChallenge', entityId: id, meta: { purpose: challenge.purpose, attempts }, ip: meta.ip });
      throw invalidOtp();
    }
    const claimed = await this.prisma.$transaction(async (tx) => {
      const result = await tx.authChallenge.updateMany({ where: { id, state: 'OTP_SENT', attemptCount: challenge.attemptCount, expiresAt: { gt: now } }, data: { state: 'CONSUMED', consumedAt: now } });
      if (result.count !== 1) return false;
      if (challenge.purpose === 'VERIFY_EMAIL') await tx.user.update({ where: { id: challenge.userId }, data: { emailVerifiedAt: now } });
      return true;
    });
    if (!claimed) throw invalidOtp();

    if (challenge.purpose === 'VERIFY_EMAIL') {
      const next = await this.createOtp({ ...challenge.user, emailVerifiedAt: now }, 'LOGIN', meta);
      return { challenge: { ...next, nextStep: 'EMAIL_OTP', maskedEmail: this.maskEmail(challenge.user.email) } };
    }
    const strongMfaRequired = policy?.strongMfaRequired ?? false;
    const privileged = ['ADMIN_TECH', 'MANAGER', 'OFFICER_NCKH', 'UNIT_HEAD'].includes(challenge.user.role);
    if (strongMfaRequired && privileged) {
      const enrollment = await this.prisma.strongMfaEnrollment.findFirst({
        where: { userId: challenge.userId, provider: 'TOTP', verifiedAt: { not: null }, revokedAt: null },
      });
      if (!enrollment) {
        throw new ForbiddenException({ error_code: 'STRONG_MFA_NOT_ENROLLED', message: 'Vai trò đặc quyền cần đăng ký MFA mạnh trước khi đăng nhập' });
      }
      const mfaChallengeId = randomUUID();
      const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      await this.prisma.authChallenge.create({
        data: {
          id: mfaChallengeId,
          userId: challenge.userId,
          purpose: 'STRONG_MFA',
          codeMac: createHash('sha256').update(mfaChallengeId).digest('hex'),
          expiresAt,
        },
      });
      return { challenge: { id: mfaChallengeId, nextStep: 'STRONG_MFA', maskedEmail: this.maskEmail(challenge.user.email), expiresAt, resendAfter: now } };
    }
    this.assertInitialPasswordValid(challenge.user);
    const tokens = await this.startSessionPublic(challenge.user, randomUUID(), meta);
    await this.audit.log({ actorId: challenge.userId, action: 'auth.login', entityType: 'User', entityId: challenge.userId, meta: { purpose: challenge.purpose }, ip: meta.ip });
    return { user: challenge.user, tokens };
  }

  /** Xoay vòng refresh token. Dùng lại token đã thu hồi => nghi bị đánh cắp => thu hồi cả chuỗi. */
  async refresh(refreshToken: string | undefined, meta: ClientMeta): Promise<{ user: User; tokens: Tokens }> {
    if (!refreshToken) throw new UnauthorizedException({ error_code: 'UNAUTHENTICATED', message: 'Chưa đăng nhập' });
    const session = await this.prisma.session.findUnique({ where: { tokenHash: sha256(refreshToken) }, include: { user: true } });
    if (!session) throw new UnauthorizedException({ error_code: 'TOKEN_INVALID', message: 'Phiên không hợp lệ' });

    if (session.revokedAt) {
      await this.prisma.session.updateMany({ where: { familyId: session.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      await this.audit.log({ actorId: session.userId, action: 'auth.refresh_reuse_detected', entityType: 'User', entityId: session.userId, ip: meta.ip });
      throw new UnauthorizedException({ error_code: 'TOKEN_REUSED', message: 'Phiên không hợp lệ, vui lòng đăng nhập lại' });
    }
    const now = new Date();
    if (session.expiresAt < now || session.lastSeenAt.getTime() + env.SESSION_IDLE_MINUTES * 60_000 <= now.getTime() || !session.user.isActive) {
      await this.prisma.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: now } });
      throw new UnauthorizedException({ error_code: 'TOKEN_EXPIRED', message: 'Phiên đã hết hạn' });
    }

    // updateMany có điều kiện revokedAt=null: hai request song song chỉ một request thắng.
    const claimed = await this.prisma.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: new Date() } });
    if (claimed.count !== 1) {
      // A concurrent request may have claimed this token after our initial read.
      // Treat it as reuse just like the already-revoked branch above.
      await this.prisma.session.updateMany({ where: { familyId: session.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      await this.audit.log({ actorId: session.userId, action: 'auth.refresh_reuse_detected', entityType: 'User', entityId: session.userId, ip: meta.ip });
      throw new UnauthorizedException({ error_code: 'TOKEN_REUSED', message: 'Phiên không hợp lệ, vui lòng đăng nhập lại' });
    }

    const tokens = await this.startSessionPublic(session.user, session.familyId, meta, session.expiresAt);
    return { user: session.user, tokens };
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    await this.prisma.session.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async startSessionPublic(user: User, familyId: string, meta: ClientMeta, absoluteExpiry?: Date): Promise<Tokens> {
    const refreshToken = randomBytes(32).toString('base64url');
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt: absoluteExpiry ?? new Date(Math.min(Date.now() + env.REFRESH_TTL_DAYS * 86_400_000, Date.now() + env.SESSION_MAX_HOURS * 3_600_000)),
        ip: meta.ip,
        userAgent: meta.userAgent?.slice(0, 255),
      },
    });
    const accessToken = await this.jwt.signAsync({ sub: user.id, sid: session.id, role: user.role, org: user.orgUnitId }, { expiresIn: env.ACCESS_TTL_SECONDS });
    return { accessToken, refreshToken };
  }

  private assertInitialPasswordValid(user: User) {
    if (user.mustChangePassword && user.initialPasswordExpiresAt && user.initialPasswordExpiresAt <= new Date()) {
      throw new UnauthorizedException({
        error_code: 'INITIAL_PASSWORD_EXPIRED',
        message: 'Mật khẩu khởi tạo đã hết hạn. Hãy yêu cầu cấp lại qua email xác minh.',
      });
    }
  }

  private async createOtp(user: User, purpose: OtpPurpose, _meta: ClientMeta) {
    const now = new Date();
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const maxResends = policy?.otpMaxResends ?? env.OTP_MAX_RESENDS;
    const windowMinutes = policy?.otpWindowMinutes ?? env.OTP_WINDOW_MINUTES;
    const ttlSeconds = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    const resendSeconds = policy?.otpResendSeconds ?? env.OTP_RESEND_SECONDS;
    const windowStart = new Date(now.getTime() - windowMinutes * 60_000);
    if (await this.countOtpSends(user.id, purpose, windowStart) >= maxResends) throw new HttpException({ error_code: 'OTP_RATE_LIMIT', message: 'Đã vượt giới hạn gửi mã. Vui lòng thử lại sau.' }, HttpStatus.TOO_MANY_REQUESTS);
    await this.prisma.authChallenge.updateMany({ where: { userId: user.id, purpose, state: 'OTP_SENT' }, data: { state: 'CANCELLED' } });
    const id = randomUUID();
    const code = this.newOtp();
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
    await this.prisma.authChallenge.create({ data: { id, userId: user.id, purpose, codeMac: this.otpMac(id, code), expiresAt, lastSentAt: now } });
    try {
      await this.sendOtp(user.email, code);
    } catch (error) {
      await this.prisma.authChallenge.updateMany({ where: { id, state: 'OTP_SENT' }, data: { state: 'DELIVERY_FAILED' } });
      throw error;
    }
    return { id, expiresAt, resendAfter: new Date(now.getTime() + resendSeconds * 1000) };
  }

  private async sendOtp(to: string, code: string) {
    const policy = await this.prisma.accountPolicy.findUnique({ where: { id: 'default' } });
    const ttlSeconds = policy?.otpTtlSeconds ?? env.OTP_TTL_SECONDS;
    await this.email.send(to, 'Mã xác thực đăng nhập – NCKH Portal', `Mã xác thực của bạn là ${code}. Mã có hiệu lực trong ${Math.ceil(ttlSeconds / 60)} phút. Không chia sẻ mã này cho bất kỳ ai.`);
  }

  private async countOtpSends(userId: string, purpose: OtpPurpose, since: Date) {
    const [created, resent] = await Promise.all([
      this.prisma.authChallenge.count({ where: { userId, purpose, createdAt: { gte: since } } }),
      this.prisma.authChallenge.aggregate({ where: { userId, purpose, lastSentAt: { gte: since } }, _sum: { resendCount: true } }),
    ]);
    return created + (resent._sum.resendCount ?? 0);
  }

  private newOtp() { return randomInt(0, 1_000_000).toString().padStart(6, '0'); }
  private otpMac(challengeId: string, code: string) { return createHmac('sha256', env.JWT_SECRET).update(`${challengeId}:${code}`).digest('hex'); }
  private maskEmail(email: string) {
    const [local, domain] = email.split('@');
    return `${local.slice(0, 1)}${'*'.repeat(Math.max(3, Math.min(local.length - 1, 8)))}@${domain}`;
  }
}
