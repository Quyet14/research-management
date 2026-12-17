import { Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { CurrentUser, RequirePermission } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { ZodPipe } from '../../common/zod.pipe';

const planFields = z.object({
  year: z.number().int().min(2000).max(9999),
  direction: z.string().trim().min(3).max(10000),
  opensAt: z.coerce.date(),
  closesAt: z.coerce.date(),
  targetCount: z.number().int().positive().max(1000000),
  budget: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/),
});
const createPlan = planFields.refine((row) => row.closesAt > row.opensAt, { path: ['closesAt'], message: 'Hạn đăng ký phải sau ngày mở' });
const planAction = z.object({ action: z.enum(['submit', 'approve', 'publish']), expectedVersion: z.number().int().positive() });
const transitions = { submit: ['DRAFT', 'SUBMITTED'], approve: ['SUBMITTED', 'APPROVED'], publish: ['APPROVED', 'PUBLISHED'] } as const;

@Controller('research/plans')
export class ResearchPlansController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    if (user.role === 'LEARNER') throw new ForbiddenException('Danh mục này chỉ dành cho người dùng nội viện');
    const canReview = this.hasGrant(user, 'research.plan.manage') || this.hasGrant(user, 'research.plan.approve');
    return this.db.researchPlan.findMany({
      where: canReview ? {} : { state: 'PUBLISHED' },
      orderBy: [{ year: 'desc' }, { revision: 'desc' }],
    });
  }

  @Post()
  @RequirePermission('research.plan.manage')
  async create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(createPlan)) dto: z.output<typeof createPlan>) {
    this.assertGrant(user, 'research.plan.manage');
    return this.transaction(async (tx) => {
      const latest = await tx.researchPlan.findFirst({ where: { year: dto.year }, orderBy: { revision: 'desc' } });
      if (latest && latest.state !== 'PUBLISHED') throw new ConflictException('Cần công bố phiên bản đang xử lý trước khi lập phiên bản mới');
      const row = await tx.researchPlan.create({ data: { ...dto, revision: (latest?.revision ?? 0) + 1, createdById: user.id } });
      await this.audit.log({ actorId: user.id, action: 'research.plan.create', entityType: 'ResearchPlan', entityId: row.id }, tx);
      return row;
    });
  }

  @Post(':id/actions')
  async act(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planAction)) dto: z.output<typeof planAction>) {
    this.assertGrant(user, dto.action === 'approve' ? 'research.plan.approve' : 'research.plan.manage');
    const [from, to] = transitions[dto.action];
    return this.transaction(async (tx) => {
      const plan = await tx.researchPlan.findUnique({ where: { id } });
      if (!plan) throw new NotFoundException('Không tìm thấy kế hoạch');
      const updated = await tx.researchPlan.updateMany({
        where: { id, version: dto.expectedVersion, state: from },
        data: { state: to, version: { increment: 1 } },
      });
      if (!updated.count) throw new ConflictException('Phiên bản kế hoạch đã thay đổi hoặc không còn ở trạng thái phù hợp');
      if (dto.action === 'publish') {
        await tx.researchPlan.updateMany({
          where: { year: plan.year, revision: { lt: plan.revision }, state: 'PUBLISHED' },
          data: { state: 'SUPERSEDED', version: { increment: 1 } },
        });
      }
      await this.audit.log({ actorId: user.id, action: `research.plan.${dto.action}`, entityType: 'ResearchPlan', entityId: id, meta: { from, to } }, tx);
      return { state: to, version: dto.expectedVersion + 1 };
    });
  }

  private async transaction<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
      return await this.db.$transaction(operation, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
        throw new ConflictException('Kế hoạch vừa được thay đổi, vui lòng tải lại');
      }
      throw error;
    }
  }

  private hasGrant(user: AuthUser, permission: string) {
    return user.role !== 'ADMIN_TECH' && user.role !== 'LEARNER' &&
      user.grants.some((grant) => grant.permission === permission && grant.scopeType === 'HOSPITAL');
  }

  private assertGrant(user: AuthUser, permission: string) {
    if (!this.hasGrant(user, permission)) throw new ForbiddenException('Cần quyền quản lý kế hoạch cấp bệnh viện');
  }
}
