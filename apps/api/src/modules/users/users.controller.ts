import { Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { z } from 'zod';
import { AccessScopeType, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { CurrentUser, RequirePermission } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { ZodPipe } from '../../common/zod.pipe';
import { AuthService } from '../auth/auth.service';
import { PERMISSION_CODES } from '../../common/permissions';
import { recognizedResults } from './scientific-portfolio';

const CreateUserDto = z.object({
  email: z.string().email().max(254),
  fullName: z.string().trim().min(2).max(120),
  role: z.nativeEnum(Role),
  orgUnitId: z.string().uuid().nullable().optional(),
  password: z.string().min(12, 'Mật khẩu tối thiểu 12 ký tự').max(200),
});
const UpdateUserDto = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).optional(),
  role: z.nativeEnum(Role).optional(),
  orgUnitId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(12).max(200).optional(),
}).refine((data) => Object.keys(data).length > 0, { message: 'Cần cung cấp ít nhất một trường cần cập nhật' });
const CreateGrantDto = z.object({
  permission: z.enum(PERMISSION_CODES),
  scopeType: z.nativeEnum(AccessScopeType),
  scopeId: z.string().uuid().nullable().optional(),
  validFrom: z.coerce.date().optional(),
  validUntil: z.coerce.date().optional(),
}).superRefine((grant, ctx) => {
  const needsId = ['UNIT', 'PROJECT', 'CLASS', 'ORG'].includes(grant.scopeType);
  if (needsId && !grant.scopeId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['scopeId'], message: 'Phạm vi này cần mã đối tượng cụ thể' });
  if (!needsId && grant.scopeId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['scopeId'], message: 'Phạm vi toàn viện/tự thân không nhận mã đối tượng' });
  if (grant.validFrom && grant.validUntil && grant.validUntil <= grant.validFrom) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['validUntil'], message: 'Thời điểm hết hiệu lực phải sau thời điểm bắt đầu' });
});
const UpdateAccountPolicyDto = z.object({
  otpTtlSeconds: z.number().int().min(60).max(3600).optional(),
  otpResendSeconds: z.number().int().min(15).max(3600).optional(),
  otpMaxResends: z.number().int().min(1).max(20).optional(),
  otpMaxAttempts: z.number().int().min(1).max(20).optional(),
  otpWindowMinutes: z.number().int().min(1).max(1440).optional(),
  initialPasswordTtlSeconds: z.number().int().min(60).max(2592000).nullable().optional(),
  passwordMinLength: z.number().int().min(8).max(128).optional(),
  strongMfaRequired: z.boolean().optional(),
  emailNotificationsEnabled: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, { message: 'Cần cung cấp ít nhất một cấu hình' });

@Controller()
export class UsersController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get('me/scientific-portfolio')
  async scientificPortfolio(@CurrentUser() user: AuthUser) {
    const [profile, memberships] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { id: true, fullName: true, email: true } }),
      this.prisma.projectMember.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        role: true,
        project: {
          select: {
            id: true, code: true, title: true, summary: true, field: true, status: true, rating: true,
            createdAt: true, updatedAt: true, acceptanceResult: true,
            orgUnit: { select: { name: true } },
            submissions: { orderBy: { submittedAt: 'desc' }, select: { version: true, submittedAt: true, snapshot: true } },
            proposals: { orderBy: { revision: 'desc' }, select: { revision: true, submittedAt: true, snapshot: true } },
            councils: { orderBy: { meetingAt: 'desc' }, select: { kind: true, meetingAt: true, state: true, decisionNo: true, conclusion: true } },
          },
        },
      },
      }),
    ]);
    const [progressReports, enrollments, outboundNominations, recognitionRows] = await Promise.all([
      this.prisma.projectProgressReport.findMany({
        where: { submittedById: user.id },
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true, period: true, percentComplete: true, achievements: true, issues: true, nextPeriodPlan: true, submittedAt: true,
          project: { select: { id: true, code: true, title: true } },
        },
      }),
      this.prisma.trainingEnrollment.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true, status: true, createdAt: true, updatedAt: true,
          program: { select: { code: true, title: true } },
          class: { select: { code: true, title: true, startsAt: true, endsAt: true } },
          evaluation: { select: { score: true, attendancePercent: true, passed: true, evaluatedAt: true } },
          certificate: { select: { serialNo: true, status: true, issuedAt: true, signedAt: true, publishedAt: true } },
        },
      }),
      this.prisma.trainingOutboundNominee.findMany({
        where: { email: profile.email },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, status: true, result: true, followUp: true, followUpDueAt: true,
          plan: { select: { code: true, title: true, provider: true, startsAt: true, endsAt: true, status: true } },
        },
      }),
      this.prisma.submission.findMany({
        where: { ownerType: 'RESEARCH_PROJECT', stageCode: 'RECOGNITION' },
        orderBy: [{ ownerId: 'asc' }, { versionNo: 'desc' }],
        select: { ownerId: true, versionNo: true, snapshot: true },
      }),
    ]);

    return {
      user: profile,
      projects: memberships.map(({ role, project }) => ({ ...project, role })),
      recognizedResults: recognizedResults(recognitionRows, user.id),
      progressReports,
      training: { enrollments, outboundNominations },
    };
  }

  @Get('org-units')
  @RequirePermission('orgunit.read')
  orgUnits() {
    return this.prisma.orgUnit.findMany({ orderBy: { name: 'asc' }, select: { id: true, code: true, name: true } });
  }

  @Get('users')
  @RequirePermission('user.manage')
  users() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { id: true, email: true, fullName: true, role: true, isActive: true, orgUnitId: true },
    });
  }

  @Get('permission-catalog')
  @RequirePermission('user.manage')
  permissionCatalog() { return PERMISSION_CODES; }

  @Get('system/account-policy')
  @RequirePermission('user.manage')
  accountPolicy() {
    return this.prisma.accountPolicy.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });
  }

  @Patch('system/account-policy')
  @RequirePermission('user.manage')
  async updateAccountPolicy(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(UpdateAccountPolicyDto)) dto: z.infer<typeof UpdateAccountPolicyDto>, @Req() req: Request) {
    const policy = await this.prisma.accountPolicy.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...dto, updatedById: actor.id },
      update: { ...dto, updatedById: actor.id },
    });
    await this.audit.log({ actorId: actor.id, action: 'system.account_policy.update', entityType: 'AccountPolicy', entityId: policy.id, meta: dto, ip: req.ip });
    return policy;
  }

  @Get('users/:id/lifecycle')
  @RequirePermission('user.manage')
  lifecycle(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.accountLifecycleEvent.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 200 });
  }

  @Post('users')
  @RequirePermission('user.manage')
  async create(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(CreateUserDto)) dto: z.infer<typeof CreateUserDto>, @Req() req: Request) {
    const email = dto.email.toLowerCase();
    const passwordHash = await AuthService.hashPassword(dto.password);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const u = await tx.user.create({
          data: { email, fullName: dto.fullName, role: dto.role, orgUnitId: dto.orgUnitId ?? null, passwordHash },
          select: { id: true, email: true, fullName: true, role: true, orgUnitId: true },
        });
        await this.audit.log({ actorId: actor.id, action: 'user.create', entityType: 'User', entityId: u.id, meta: { role: u.role }, ip: req.ip }, tx);
        return u;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({ error_code: 'EMAIL_TAKEN', message: 'Email đã được sử dụng' });
      }
      throw error;
    }
  }

  @Patch('users/:id')
  @RequirePermission('user.manage')
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(UpdateUserDto)) dto: z.infer<typeof UpdateUserDto>,
    @Req() req: Request,
  ) {
    if (actor.id === id && (dto.isActive === false || (dto.role && dto.role !== actor.role))) {
      throw new ForbiddenException({ error_code: 'SELF_LOCKOUT', message: 'Không thể tự khóa hoặc đổi vai trò của chính tài khoản đang đăng nhập' });
    }

    const { password, ...fields } = dto;
    const data = {
      ...fields,
      ...(dto.email ? { email: dto.email.toLowerCase(), emailVerifiedAt: null } : {}),
      ...(password ? { passwordHash: await AuthService.hashPassword(password) } : {}),
    };

    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.user.findUnique({ where: { id }, select: { email: true, fullName: true, role: true, orgUnitId: true, isActive: true } });
        const user = await tx.user.update({
          where: { id },
          data,
          select: { id: true, email: true, fullName: true, role: true, isActive: true, orgUnitId: true },
        });
        if (dto.isActive === false || password || dto.email) {
          await tx.session.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }
        await this.audit.log({
          actorId: actor.id,
          action: 'user.update',
          entityType: 'User',
          entityId: id,
          meta: { fields: [...Object.keys(fields), ...(password ? ['password'] : [])] },
          ip: req.ip,
        }, tx);
        await tx.accountLifecycleEvent.create({
          data: {
            userId: id, actorId: actor.id, action: dto.email ? 'email.change' : 'user.update',
            reason: null,
            fromValue: before ? JSON.stringify({ email: before.email, role: before.role, isActive: before.isActive }) : null,
            toValue: JSON.stringify({ email: user.email, role: user.role, isActive: user.isActive }),
            ip: req.ip,
          },
        });
        return user;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException({ error_code: 'USER_NOT_FOUND', message: 'Không tìm thấy tài khoản' });
      }
      throw error;
    }
  }

  @Get('users/:id/grants')
  @RequirePermission('user.manage')
  async grants(@Param('id', ParseUUIDPipe) id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) throw new NotFoundException({ error_code: 'USER_NOT_FOUND', message: 'Không tìm thấy tài khoản' });
    return this.prisma.userPermissionGrant.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' } });
  }

  @Post('users/:id/grants')
  @RequirePermission('user.manage')
  async grant(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(CreateGrantDto)) dto: z.infer<typeof CreateGrantDto>,
    @Req() req: Request,
  ) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) throw new NotFoundException({ error_code: 'USER_NOT_FOUND', message: 'Không tìm thấy tài khoản' });
    const systemPermission = dto.permission === 'user.manage' || dto.permission === 'orgunit.read';
    if ((target.role === 'ADMIN_TECH') !== systemPermission) {
      throw new ForbiddenException({ error_code: 'ROLE_PERMISSION_BOUNDARY', message: 'Quyền quản trị nền tảng và quyền nghiệp vụ không được gán chéo vai trò' });
    }
    return this.prisma.$transaction(async (tx) => {
      const grant = await tx.userPermissionGrant.create({
        data: {
          userId: id, permission: dto.permission, scopeType: dto.scopeType, scopeId: dto.scopeId ?? null,
          validFrom: dto.validFrom ?? new Date(), validUntil: dto.validUntil ?? null, grantedById: actor.id,
        },
      });
      await this.audit.log({ actorId: actor.id, action: 'user.permission.grant', entityType: 'UserPermissionGrant', entityId: grant.id, meta: { userId: id, permission: dto.permission, scopeType: dto.scopeType, scopeId: dto.scopeId ?? null, validUntil: dto.validUntil?.toISOString() ?? null }, ip: req.ip }, tx);
      await tx.accountLifecycleEvent.create({ data: { userId: id, actorId: actor.id, action: 'permission.granted', toValue: dto.permission, ip: req.ip } });
      return grant;
    });
  }

  @Post('users/:id/grants/:grantId/revoke')
  @RequirePermission('user.manage')
  async revokeGrant(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('grantId', ParseUUIDPipe) grantId: string,
    @Req() req: Request,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const grant = await tx.userPermissionGrant.findFirst({ where: { id: grantId, userId: id, revokedAt: null } });
      if (!grant) throw new NotFoundException({ error_code: 'GRANT_NOT_FOUND', message: 'Không tìm thấy quyền đang hiệu lực' });
      await tx.userPermissionGrant.update({ where: { id: grantId }, data: { revokedAt: new Date() } });
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.accountLifecycleEvent.create({ data: { userId: id, actorId: actor.id, action: 'permission.revoked', toValue: grant.permission, ip: req.ip } });
      await this.audit.log({ actorId: actor.id, action: 'user.permission.revoke', entityType: 'UserPermissionGrant', entityId: grantId, meta: { userId: id, permission: grant.permission }, ip: req.ip }, tx);
      return { id: grantId, revoked: true };
    });
  }
}
