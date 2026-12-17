import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { CurrentUser, Public, RequirePermission } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { ZodPipe } from '../../common/zod.pipe';
import { env } from '../../config/env';
import { EmailGatewayService } from '../auth/email-gateway.service';
import { AuthService } from '../auth/auth.service';
import { ActivateLearnerDto, CreateLearnerAccountRequestDto, LearnerRequestAccessDto, ProvisionLearnerAccountDto, ResubmitLearnerRequestDto, ReviewLearnerRequestDto, VerifyLearnerEmailDto } from './learner-account.dto';

const reviewPermission = 'training.account_request.review';
const requestAccessCookie = 'learner_request_access';
const requestPath = (id: string) => `/api/v1/training/account-requests/${id}`;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const codeMac = (id: string, code: string) => createHmac('sha256', env.JWT_SECRET).update(`learner-request:${id}:${code}`).digest('hex');
const transitions = { receive: ['SUBMITTED', 'REVIEW'], return: ['REVIEW', 'RETURNED'], reject: ['REVIEW', 'REJECTED'], approve: ['REVIEW', 'APPROVED'] } as const;

@Controller('training/account-requests')
export class LearnerAccountController {
  constructor(private readonly db: PrismaService, private readonly email: EmailGatewayService, private readonly audit: AuditService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  async create(@Body(new ZodPipe(CreateLearnerAccountRequestDto)) dto: CreateLearnerAccountRequestDto, @Res({ passthrough: true }) res: Response) {
    const { privacyAcknowledged, ...profile } = dto;
    const email = profile.email.toLowerCase();
    const id = randomUUID();
    const token = randomBytes(32).toString('base64url');
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const expires = new Date(Date.now() + env.OTP_TTL_SECONDS * 1_000);
    await this.db.$transaction(async (tx) => {
      await tx.learnerAccountRequest.create({ data: {
        ...profile, email, id, requestAccessHash: digest(token), emailCodeMac: codeMac(id, code), emailCodeExpiresAt: expires,
      } });
      await this.audit.log({ action: 'training.account.request.create', entityType: 'LearnerAccountRequest', entityId: id, meta: { privacyAcknowledged } }, tx);
    });
    await this.email.send(email, 'Mã xác minh hồ sơ học viên', `Mã xác minh: ${code}. Mã có hiệu lực trong ${env.OTP_TTL_SECONDS} giây.`);
    this.setRequestAccessCookie(res, id, token);
    return { id, expiresAt: expires };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/resend-verification')
  async resendVerification(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(LearnerRequestAccessDto)) dto: LearnerRequestAccessDto, @Req() req: Request) {
    return this.sendCode(id, this.getRequestAccessToken(req, dto.accessToken), 'DRAFT');
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/verify-email')
  async verify(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(VerifyLearnerEmailDto)) dto: VerifyLearnerEmailDto, @Req() req: Request) {
    const accessToken = this.getRequestAccessToken(req, dto.accessToken);
    const row = await this.db.learnerAccountRequest.findFirst({ where: { id, requestAccessHash: digest(accessToken) } });
    if (!row) throw new NotFoundException('Không tìm thấy hồ sơ');
    if (row.requestNo) return { requestNo: row.requestNo, status: row.status };
    const now = new Date();
    const expected = Buffer.from(row.emailCodeMac, 'hex');
    const valid = timingSafeEqual(expected, Buffer.from(codeMac(id, dto.otp), 'hex'));
    const requestNo = `HV-${id.replace(/-/g, '').toUpperCase()}`;
    const result = await this.db.$transaction(async (tx) => {
      const changed = await tx.learnerAccountRequest.updateMany({
        where: { id, status: 'DRAFT', emailCodeExpiresAt: { gt: now }, emailCodeAttempts: { lt: env.OTP_MAX_ATTEMPTS }, version: row.version },
        data: valid ? { status: 'SUBMITTED', emailVerifiedAt: now, submittedAt: now, requestNo, version: { increment: 1 } } : { emailCodeAttempts: { increment: 1 } },
      });
      if (!changed.count || !valid) return false;
      await tx.learnerAccountRequestHistory.create({ data: { requestId: id, action: 'submit', fromState: 'DRAFT', toState: 'SUBMITTED' } });
      await this.audit.log({ action: 'training.account.request.submit', entityType: 'LearnerAccountRequest', entityId: id }, tx);
      return true;
    });
    if (!result) throw new BadRequestException('Mã xác minh không đúng, đã hết hạn hoặc đã vượt số lần thử');
    return { requestNo, status: 'SUBMITTED' };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post(':id/status')
  async status(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(LearnerRequestAccessDto)) dto: LearnerRequestAccessDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = req.cookies?.[requestAccessCookie];
    const accessToken = this.getRequestAccessToken(req, dto.accessToken);
    if (!cookieToken && dto.accessToken) this.setRequestAccessCookie(res, id, dto.accessToken);
    return this.statusFor(id, accessToken);
  }

  private async statusFor(id: string, accessToken: string) {
    const row = await this.db.learnerAccountRequest.findFirst({
      where: { id, requestAccessHash: digest(accessToken) },
      select: {
        requestNo: true, status: true, version: true, reason: true, fullName: true, phone: true, orgName: true, trainingNeed: true,
        activationRequired: true, account: { select: { mustChangePassword: true } },
      },
    });
    if (!row) throw new NotFoundException('Không tìm thấy hồ sơ');
    const { account, ...publicRow } = row;
    return { ...publicRow, activationAvailable: row.activationRequired && !!account?.mustChangePassword };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/resubmit')
  async resubmit(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ResubmitLearnerRequestDto)) dto: ResubmitLearnerRequestDto, @Req() req: Request) {
    const accessToken = this.getRequestAccessToken(req, dto.accessToken);
    const { expectedVersion, privacyAcknowledged, fullName, phone, orgName, trainingNeed } = dto;
    await this.db.$transaction(async (tx) => {
      const row = await tx.learnerAccountRequest.findFirst({ where: { id, requestAccessHash: digest(accessToken) } });
      if (!row) throw new NotFoundException('Không tìm thấy hồ sơ');
      const changed = await tx.learnerAccountRequest.updateMany({
        where: { id, status: 'RETURNED', version: expectedVersion, emailVerifiedAt: { not: null } },
        data: { fullName, phone: phone ?? null, orgName: orgName ?? null, trainingNeed: trainingNeed ?? null,
          status: 'SUBMITTED', submittedAt: new Date(), reason: null, reviewedAt: null, reviewerId: null,
          version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Hồ sơ đã thay đổi hoặc chưa được trả để bổ sung');
      await tx.learnerAccountRequestHistory.create({ data: { requestId: id, action: 'resubmit', fromState: 'RETURNED', toState: 'SUBMITTED' } });
      await this.audit.log({ action: 'training.account.request.resubmit', entityType: 'LearnerAccountRequest', entityId: id, meta: { privacyAcknowledged } }, tx);
    });
    return this.statusFor(id, accessToken);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post(':id/activation-code')
  async activationCode(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(LearnerRequestAccessDto)) dto: LearnerRequestAccessDto, @Req() req: Request) {
    return this.sendCode(id, this.getRequestAccessToken(req, dto.accessToken), 'PROVISIONED');
  }

  private async sendCode(id: string, accessToken: string, status: 'DRAFT' | 'PROVISIONED') {
    const row = await this.db.learnerAccountRequest.findFirst({
      where: { id, requestAccessHash: digest(accessToken) },
      include: { account: { select: { mustChangePassword: true } } },
    });
    if (!row) throw new NotFoundException('Không tìm thấy hồ sơ');
    const activation = status === 'PROVISIONED';
    if (activation && (!row.activationRequired || !row.account?.mustChangePassword)) {
      throw new ConflictException('Hồ sơ đã được liên kết với tài khoản hiện có hoặc tài khoản đã kích hoạt');
    }
    const now = Date.now();
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const changed = await this.db.learnerAccountRequest.updateMany({
      where: { id, version: row.version, status, emailCodeResends: { lt: env.OTP_MAX_RESENDS + (activation ? 1 : 0) },
        emailVerifiedAt: activation ? { not: null } : null,
        emailLastSentAt: { lte: new Date(now - env.OTP_RESEND_SECONDS * 1000) } },
      data: { emailLastSentAt: new Date(now), emailCodeExpiresAt: new Date(now + env.OTP_TTL_SECONDS * 1000),
        emailCodeMac: codeMac(activation ? `activation:${id}` : id, code), emailCodeAttempts: 0,
        emailCodeResends: { increment: 1 }, version: { increment: 1 } },
    });
    if (!changed.count) throw new ConflictException('Chưa thể gửi mã. Hồ sơ có thể đã đổi trạng thái, chưa hết thời gian chờ hoặc đã vượt giới hạn gửi lại.');
    const purpose = activation ? 'kích hoạt tài khoản' : 'xác minh hồ sơ';
    try {
      await this.email.send(row.email, `Mã ${purpose} học viên`, `Mã ${purpose}: ${code}. Mã có hiệu lực trong ${env.OTP_TTL_SECONDS} giây.`);
    } catch (error) {
      await this.db.learnerAccountRequest.updateMany({
        where: { id, status, version: row.version + 1 },
        data: { emailCodeExpiresAt: new Date(), emailCodeResends: { decrement: 1 } },
      });
      throw error;
    }
    return { sent: true };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post(':id/activate')
  async activate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(ActivateLearnerDto)) dto: ActivateLearnerDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const accessToken = this.getRequestAccessToken(req, dto.accessToken);
    const row = await this.db.learnerAccountRequest.findFirst({
      where: { id, requestAccessHash: digest(accessToken) },
      include: { account: true },
    });
    if (!row) throw new NotFoundException('Không tìm thấy hồ sơ');
    if (row.status !== 'PROVISIONED' || !row.activationRequired || !row.account) {
      throw new ConflictException('Tài khoản này không cần quy trình kích hoạt mới');
    }
    if (!row.account.mustChangePassword) throw new ConflictException('Tài khoản đã hoàn tất đổi mật khẩu khởi tạo');
    const valid = timingSafeEqual(Buffer.from(row.emailCodeMac, 'hex'), Buffer.from(codeMac(`activation:${id}`, dto.otp), 'hex'));
    const conditions = { id, version: row.version, status: 'PROVISIONED' as const,
      emailCodeExpiresAt: { gt: new Date() }, emailCodeAttempts: { lt: env.OTP_MAX_ATTEMPTS } };
    if (!valid) {
      await this.db.learnerAccountRequest.updateMany({ where: conditions, data: { emailCodeAttempts: { increment: 1 } } });
      throw new BadRequestException('Mã kích hoạt không hợp lệ hoặc đã hết hạn');
    }
    const initialPassword = randomBytes(18).toString('base64url');
    const passwordHash = await AuthService.hashPassword(initialPassword);
    const policy = await this.db.accountPolicy.findUnique({ where: { id: 'default' } });
    const ttlSeconds = policy?.initialPasswordTtlSeconds ?? env.LEARNER_INITIAL_PASSWORD_TTL_SECONDS;
    const expiresAt = ttlSeconds ? new Date(Date.now() + ttlSeconds * 1_000) : null;
    await this.db.$transaction(async (tx) => {
      const now = new Date();
      const changed = await tx.learnerAccountRequest.updateMany({
        where: { ...conditions, emailCodeExpiresAt: { gt: now } },
        data: { emailCodeExpiresAt: now, version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Mã đã hết hạn hoặc hồ sơ vừa được cập nhật');
      const activated = await tx.user.updateMany({
        where: { id: row.accountId!, mustChangePassword: true },
        data: { passwordHash, isActive: true, mustChangePassword: true, initialPasswordExpiresAt: expiresAt, emailVerifiedAt: now },
      });
      if (!activated.count) throw new ConflictException('Tài khoản vừa được kích hoạt hoặc cập nhật');
      await tx.learnerAccountRequestHistory.create({ data: { requestId: id, action: 'activate', fromState: 'PROVISIONED', toState: 'PROVISIONED' } });
      await this.audit.log({ action: 'training.account.request.activate', entityType: 'LearnerAccountRequest', entityId: id }, tx);
    });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.clearCookie(requestAccessCookie, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      path: requestPath(id),
    });
    return { status: 'PROVISIONED', initialPassword, expiresAt };
  }

  private getRequestAccessToken(req: Request, bodyToken?: string) {
    const token = req.cookies?.[requestAccessCookie] ?? bodyToken;
    if (!token) throw new NotFoundException('Không tìm thấy hồ sơ');
    return token;
  }

  private setRequestAccessCookie(res: Response, id: string, token: string) {
    res.cookie(requestAccessCookie, token, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      path: requestPath(id),
    });
  }

  @Get()
  @RequirePermission(reviewPermission)
  list(@CurrentUser() user: AuthUser) {
    this.assertReviewer(user);
    return this.db.learnerAccountRequest.findMany({
      where: { submittedAt: { not: null } },
      select: { id: true, requestNo: true, fullName: true, email: true, orgName: true, phone: true, trainingNeed: true, status: true, version: true, reason: true },
      orderBy: [{ submittedAt: 'desc' }, { id: 'asc' }],
      take: 100,
    });
  }

  @Post(':id/review')
  @RequirePermission(reviewPermission)
  async review(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ReviewLearnerRequestDto)) dto: ReviewLearnerRequestDto) {
    this.assertReviewer(user);
    const [fromState, toState] = transitions[dto.action];
    return this.db.$transaction(async (tx) => {
      const changed = await tx.learnerAccountRequest.updateMany({
        where: { id, status: fromState, version: dto.expectedVersion },
        data: { status: toState, version: { increment: 1 }, reviewerId: user.id, reason: dto.reason ?? null, reviewedAt: new Date(),
          ...(toState === 'APPROVED' ? { emailCodeResends: 0, emailLastSentAt: new Date(0), emailCodeExpiresAt: new Date() } : {}) },
      });
      if (!changed.count) throw new ConflictException('Hồ sơ đã thay đổi hoặc thao tác không phù hợp với trạng thái hiện tại');
      await tx.learnerAccountRequestHistory.create({ data: { requestId: id, action: dto.action, fromState, toState, actorId: user.id, reason: dto.reason } });
      await this.audit.log({ actorId: user.id, action: `training.account.request.${dto.action}`, entityType: 'LearnerAccountRequest', entityId: id }, tx);
      const policy = await tx.accountPolicy.findUnique({ where: { id: 'default' } });
      if (policy?.emailNotificationsEnabled) {
        const request = await tx.learnerAccountRequest.findUnique({ where: { id }, select: { email: true, fullName: true, requestNo: true } });
        if (request) {
          const subject = toState === 'APPROVED' ? 'Hồ sơ tài khoản học viên đã được duyệt'
            : toState === 'RETURNED' ? 'Hồ sơ tài khoản học viên cần bổ sung'
              : toState === 'REJECTED' ? 'Hồ sơ tài khoản học viên không được duyệt'
                : 'Hồ sơ tài khoản học viên đã tiếp nhận';
          const text = `${request.fullName}, hồ sơ ${request.requestNo ?? ''} đã chuyển sang trạng thái ${toState}.${dto.reason ? ` Lý do: ${dto.reason}` : ''}`;
          await tx.outboxEvent.create({ data: { type: 'account.email_notification', payload: { to: request.email, subject, text } } });
        }
      }
      return { status: toState, version: dto.expectedVersion + 1 };
    });
  }

  @Post(':id/provision')
  @RequirePermission(reviewPermission)
  async provision(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(ProvisionLearnerAccountDto)) dto: ProvisionLearnerAccountDto,
    @Req() req: Request,
  ) {
    this.assertReviewer(user);
    const key = req.header('Idempotency-Key')?.trim();
    if (!key || key.length < 8 || key.length > 200) {
      throw new BadRequestException({ error_code: 'IDEMPOTENCY_KEY_INVALID', message: 'Cần Idempotency-Key dài từ 8 đến 200 ký tự' });
    }
    const scope = `POST:/training/account-requests/${id}/provision`;
    const requestHash = digest(`${scope}\n${JSON.stringify(dto)}`);
    const previous = await this.db.idempotencyRecord.findUnique({ where: { actorId_key: { actorId: user.id, key } } });
    if (previous) {
      if (previous.scope !== scope || previous.requestHash !== requestHash) {
        throw new ConflictException({ error_code: 'IDEMPOTENCY_KEY_REUSED', message: 'Idempotency-Key đã được dùng cho yêu cầu khác' });
      }
      const request = await this.db.learnerAccountRequest.findUniqueOrThrow({
        where: { id }, select: { status: true, activationRequired: true },
      });
      return { status: request.status, activationRequired: request.activationRequired };
    }
    try {
      return await this.db.$transaction(async (tx) => {
        const request = await tx.learnerAccountRequest.findUnique({ where: { id } });
        if (!request) throw new NotFoundException('Không tìm thấy hồ sơ');
        if (request.status !== 'APPROVED' || request.version !== dto.expectedVersion) {
          if (request.status !== 'PROVISIONED' || !request.accountId) {
            throw new ConflictException('Hồ sơ chưa được duyệt hoặc đã thay đổi');
          }
        }

        let accountId = request.accountId;
        let activationRequired = request.activationRequired;
        if (request.status === 'APPROVED') {
          let person = await tx.person.findUnique({ where: { email: request.email } });
          if (!person) {
            person = await tx.person.create({
              data: {
                personCode: `HV-${request.id.replace(/-/g, '').toUpperCase()}`,
                fullName: request.fullName,
                email: request.email,
                phone: request.phone,
              },
            });
          }
          const existing = await tx.user.findUnique({ where: { email: request.email } });
          if (existing && !existing.isActive) {
            throw new ConflictException({ error_code: 'ACCOUNT_INACTIVE', message: 'Email này thuộc tài khoản đang bị khóa; cần xử lý tài khoản hiện có trước khi liên kết' });
          }
          if (existing) {
            accountId = existing.id;
            activationRequired = false;
            await tx.user.update({ where: { id: existing.id }, data: { personId: person.id } });
          } else {
            const placeholderPasswordHash = await AuthService.hashPassword(randomBytes(32).toString('base64url'));
            const account = await tx.user.create({
              data: {
                email: request.email, fullName: request.fullName, role: 'LEARNER', isActive: false,
                personId: person.id, mustChangePassword: true, emailVerifiedAt: request.emailVerifiedAt, passwordHash: placeholderPasswordHash,
              },
              select: { id: true },
            });
            accountId = account.id;
            activationRequired = true;
          }
          const now = new Date();
          const changed = await tx.learnerAccountRequest.updateMany({
            where: { id, status: 'APPROVED', version: dto.expectedVersion },
            data: {
              status: 'PROVISIONED', accountId, personId: person.id, activationRequired, provisionedAt: now, version: { increment: 1 },
            },
          });
          if (!changed.count) throw new ConflictException('Hồ sơ vừa được cập nhật; hãy tải lại');
          await tx.learnerAccountRequestHistory.create({
            data: { requestId: id, action: 'provision', fromState: 'APPROVED', toState: 'PROVISIONED', actorId: user.id },
          });
          await this.audit.log({
            actorId: user.id, action: 'training.account.request.provision', entityType: 'LearnerAccountRequest', entityId: id,
            meta: { accountId, activationRequired }, ip: req.ip,
          }, tx);
          const policy = await tx.accountPolicy.findUnique({ where: { id: 'default' } });
          if (policy?.emailNotificationsEnabled) {
            await tx.outboxEvent.create({
              data: {
                type: 'account.email_notification',
                payload: {
                  to: request.email,
                  subject: 'Tài khoản học viên đã được cấp',
                  text: `Hồ sơ ${request.requestNo ?? ''} đã được cấp hoặc liên kết tài khoản. ${activationRequired ? 'Vui lòng thực hiện kích hoạt qua email.' : 'Bạn có thể đăng nhập bằng tài khoản hiện có.'}`,
                },
              },
            });
          }
        }
        await tx.idempotencyRecord.create({
          data: { actorId: user.id, key, scope, requestHash, resourceType: 'LearnerAccountRequest', resourceId: id },
        });
        return { status: 'PROVISIONED', activationRequired };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email hoặc Idempotency-Key đã được sử dụng; tải lại hồ sơ và thử lại');
      }
      throw error;
    }
  }

  private assertReviewer(user: AuthUser) {
    if (!user.grants.some((grant) => grant.permission === reviewPermission && grant.scopeType === 'HOSPITAL')) {
      throw new ForbiddenException('Không có quyền xét hồ sơ học viên phạm vi bệnh viện');
    }
  }
}
