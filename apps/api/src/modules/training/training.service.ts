import { ConflictException, ForbiddenException, Injectable, NotFoundException, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma, TrainingAttendanceState, TrainingEnrollmentState } from '@prisma/client';
import { createHash, createHmac, timingSafeEqual, randomUUID } from 'crypto';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { resolve, sep } from 'path';
import { PrismaService, Tx } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { can, Permission } from '../../common/permissions';
import { env } from '../../config/env';
import {
  AttendanceDto, CreateClassDto, CreateProgramDto, CreateSessionDto, EnrollDto,
  EnrollmentActionDto, EvaluationDto, CreateOutboundPlanDto, OutboundPlanActionDto,
  CreateNomineeDto, UpdateNomineeDto, TrainingCertificateActionDto,
  CreateOutboundRequestDto, OutboundRequestActionDto, TrainingDocumentCreateDto, TrainingDocumentActionDto,
} from './training.dto';

const programInclude = {
  orgUnit: { select: { id: true, code: true, name: true } },
  classes: { orderBy: { startsAt: 'asc' as const } },
  _count: { select: { enrollments: true } },
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

type TrainingCertificateForSigning = {
  id: string;
  serialNo: string | null;
  enrollment: {
    user: { fullName: string };
    program: { title: string };
  };
};

@Injectable()
export class TrainingService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private canScope(user: AuthUser, permission: Permission, orgUnitId: string, classId?: string) {
    if (!can(user.role, permission, user.grants)) return false;
    return user.grants.some((grant) => grant.permission === permission && (
      grant.scopeType === 'HOSPITAL' ||
      (grant.scopeType === 'UNIT' && grant.scopeId === orgUnitId) ||
      (!!classId && grant.scopeType === 'CLASS' && grant.scopeId === classId)
    ));
  }

  private assertScope(user: AuthUser, permission: Permission, orgUnitId: string, classId?: string) {
    if (!this.canScope(user, permission, orgUnitId, classId)) {
      throw new ForbiddenException({ error_code: 'SCOPE_FORBIDDEN', message: 'Không có quyền trong phạm vi đơn vị/lớp này' });
    }
  }

  async listOutboundPlans(user: AuthUser) {
    const grants = user.grants.filter((g) => g.permission === 'training.outbound.manage' || g.permission === 'training.outbound.review');
    const hospital = grants.some((g) => g.scopeType === 'HOSPITAL');
    const unitIds = [...new Set(grants.filter((g) => g.scopeType === 'UNIT' && g.scopeId).map((g) => g.scopeId!))];
    const where: Prisma.TrainingOutboundPlanWhereInput = hospital ? {} : { orgUnitId: { in: unitIds } };
    return this.prisma.trainingOutboundPlan.findMany({ where, include: { nominees: { orderBy: { createdAt: 'asc' } } }, orderBy: [{ startsAt: 'desc' }, { code: 'asc' }] });
  }

  async createOutboundPlan(user: AuthUser, dto: CreateOutboundPlanDto, ip?: string) {
    this.assertScope(user, 'training.outbound.manage', dto.orgUnitId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const plan = await tx.trainingOutboundPlan.create({ data: { ...dto, code: dto.code.toUpperCase(), budget: dto.budget, createdById: user.id } });
        await this.audit.log({ actorId: user.id, action: 'training.outbound.create', entityType: 'TrainingOutboundPlan', entityId: plan.id, meta: { code: plan.code, orgUnitId: plan.orgUnitId }, ip }, tx);
        return plan;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException({ error_code: 'PLAN_CODE_TAKEN', message: 'Mã kế hoạch đã tồn tại' });
      throw error;
    }
  }

  async outboundPlanAction(user: AuthUser, id: string, dto: OutboundPlanActionDto, ip?: string) {
    const plan = await this.prisma.trainingOutboundPlan.findUnique({ where: { id }, include: { nominees: true } });
    if (!plan) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy kế hoạch đào tạo ngoại viện' });
    const permission: Permission = dto.action === 'approve' ? 'training.outbound.review' : 'training.outbound.manage';
    this.assertScope(user, permission, plan.orgUnitId);
    if (plan.version !== dto.expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Kế hoạch đã được cập nhật; hãy tải lại' });
    const transitions: Record<OutboundPlanActionDto['action'], { from: string[]; to: 'SUBMITTED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' }> = {
      submit: { from: ['DRAFT'], to: 'SUBMITTED' }, approve: { from: ['SUBMITTED'], to: 'APPROVED' },
      start: { from: ['APPROVED'], to: 'IN_PROGRESS' }, complete: { from: ['IN_PROGRESS'], to: 'COMPLETED' },
      cancel: { from: ['DRAFT', 'SUBMITTED', 'APPROVED'], to: 'CANCELLED' },
    };
    const transition = transitions[dto.action];
    if (!transition.from.includes(plan.status)) throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Thao tác không phù hợp trạng thái kế hoạch' });
    if (dto.action === 'complete' && plan.nominees.some((row) => !['REJECTED', 'FOLLOW_UP_DONE'].includes(row.status))) {
      throw new ConflictException({ error_code: 'NOMINEE_OUTCOME_PENDING', message: 'Cần hoàn tất kết quả và theo dõi sau đào tạo cho từng đề cử trước khi đóng kế hoạch' });
    }
    const changed = await this.prisma.trainingOutboundPlan.updateMany({ where: { id, version: dto.expectedVersion, status: { in: transition.from as any } }, data: { status: transition.to, version: { increment: 1 } } });
    if (!changed.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Kế hoạch đã được cập nhật; hãy tải lại' });
    await this.audit.log({ actorId: user.id, action: `training.outbound.${dto.action}`, entityType: 'TrainingOutboundPlan', entityId: id, meta: { from: plan.status, to: transition.to, reason: dto.reason }, ip });
    return this.prisma.trainingOutboundPlan.findUnique({ where: { id }, include: { nominees: true } });
  }

  async addOutboundNominee(user: AuthUser, planId: string, dto: CreateNomineeDto, ip?: string) {
    const plan = await this.prisma.trainingOutboundPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy kế hoạch đào tạo ngoại viện' });
    this.assertScope(user, 'training.outbound.manage', plan.orgUnitId);
    if (!['DRAFT', 'SUBMITTED', 'APPROVED'].includes(plan.status)) throw new ConflictException({ error_code: 'PLAN_LOCKED', message: 'Không thể thêm đề cử khi kế hoạch đã bắt đầu' });
    const nominee = await this.prisma.trainingOutboundNominee.create({ data: { ...dto, planId, nominatedById: user.id } });
    await this.audit.log({ actorId: user.id, action: 'training.outbound.nominee.add', entityType: 'TrainingOutboundNominee', entityId: nominee.id, meta: { planId }, ip });
    return nominee;
  }

  async updateOutboundNominee(user: AuthUser, id: string, dto: UpdateNomineeDto, ip?: string) {
    const nominee = await this.prisma.trainingOutboundNominee.findUnique({ where: { id }, include: { plan: true } });
    if (!nominee) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy đề cử' });
    const permission: Permission = ['approve', 'reject'].includes(dto.action) ? 'training.outbound.review' : 'training.outbound.manage';
    this.assertScope(user, permission, nominee.plan.orgUnitId);
    if (['approve', 'reject'].includes(dto.action) && !['SUBMITTED', 'APPROVED'].includes(nominee.plan.status)) {
      throw new ConflictException({ error_code: 'PLAN_LOCKED', message: 'Kế hoạch không còn trong giai đoạn xét đề cử' });
    }
    if (['attended', 'passed', 'failed'].includes(dto.action) && nominee.plan.status !== 'IN_PROGRESS') {
      throw new ConflictException({ error_code: 'PLAN_NOT_IN_PROGRESS', message: 'Chỉ ghi nhận tham dự và kết quả khi kế hoạch đang diễn ra' });
    }
    if (dto.action === 'follow_up' && !['IN_PROGRESS', 'COMPLETED'].includes(nominee.plan.status)) {
      throw new ConflictException({ error_code: 'PLAN_NOT_STARTED', message: 'Chỉ ghi nhận hậu đào tạo sau khi khóa học bắt đầu' });
    }
    if (nominee.version !== dto.expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đề cử đã được cập nhật; hãy tải lại' });
    const next = ({ approve: 'APPROVED', reject: 'REJECTED', attended: 'ATTENDED', passed: 'PASSED', failed: 'FAILED', follow_up: 'FOLLOW_UP_DONE' } as const)[dto.action];
    const allowed: Record<UpdateNomineeDto['action'], string[]> = {
      approve: ['NOMINATED'], reject: ['NOMINATED'], attended: ['APPROVED'], passed: ['ATTENDED'], failed: ['ATTENDED'], follow_up: ['PASSED', 'FAILED'],
    };
    if (!allowed[dto.action].includes(nominee.status)) throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Thao tác không phù hợp trạng thái đề cử' });
    if (['passed', 'failed'].includes(dto.action) && !dto.result?.trim()) throw new BadRequestException({ error_code: 'RESULT_REQUIRED', message: 'Cần ghi nhận kết quả đào tạo' });
    if (dto.action === 'follow_up' && !dto.followUp?.trim()) throw new BadRequestException({ error_code: 'FOLLOW_UP_REQUIRED', message: 'Cần ghi nhận nội dung hậu đào tạo' });
    const data = { status: next, result: dto.result ?? undefined, followUp: dto.followUp ?? undefined, followUpDueAt: dto.followUpDueAt ?? undefined, version: { increment: 1 } };
    const changed = await this.prisma.trainingOutboundNominee.updateMany({ where: { id, version: dto.expectedVersion, status: nominee.status }, data });
    if (!changed.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đề cử đã được cập nhật; hãy tải lại' });
    await this.audit.log({ actorId: user.id, action: `training.outbound.nominee.${dto.action}`, entityType: 'TrainingOutboundNominee', entityId: id, meta: { from: nominee.status, to: next, reason: dto.reason }, ip });
    return this.prisma.trainingOutboundNominee.findUnique({ where: { id } });
  }

  async listOutboundRequests(user: AuthUser) {
    const where: Prisma.TrainingOutboundRequestWhereInput =
      user.grants.some((grant) => grant.permission === 'training.outbound.review' && grant.scopeType === 'HOSPITAL')
        ? {}
        : {
            OR: [
              { requesterId: user.id },
              { orgUnitId: { in: [...new Set(user.grants.filter((grant) => grant.permission === 'training.outbound.review' && grant.scopeType === 'UNIT').map((grant) => grant.scopeId!).filter(Boolean))] } },
            ],
          };
    return this.prisma.trainingOutboundRequest.findMany({
      where,
      include: { history: { orderBy: { createdAt: 'asc' } } },
      orderBy: [{ createdAt: 'desc' }, { requestNo: 'asc' }],
    });
  }

  async createOutboundRequest(user: AuthUser, dto: CreateOutboundRequestDto, ip?: string) {
    if (!user.orgUnitId) throw new BadRequestException({ error_code: 'UNIT_REQUIRED', message: 'Tài khoản phải gắn đơn vị công tác để đề nghị đào tạo ngoại viện' });
    const requestNo = `DT-OUT-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.trainingOutboundRequest.create({
        data: {
          requestNo, requesterId: user.id, orgUnitId: user.orgUnitId!,
          title: dto.title, provider: dto.provider, description: dto.description,
          startsAt: dto.startsAt, endsAt: dto.endsAt, budgetEstimate: dto.budgetEstimate,
          evidence: dto.evidence as Prisma.InputJsonValue | undefined,
        },
      });
      await tx.trainingOutboundRequestHistory.create({
        data: { requestId: request.id, action: 'create', fromState: 'DRAFT', toState: 'DRAFT', actorId: user.id },
      });
      await this.audit.log({ actorId: user.id, action: 'training.outbound_request.create', entityType: 'TrainingOutboundRequest', entityId: request.id, ip }, tx);
      return request;
    });
  }

  async outboundRequestAction(user: AuthUser, id: string, dto: OutboundRequestActionDto, ip?: string) {
    const request = await this.prisma.trainingOutboundRequest.findUnique({
      where: { id }, include: { history: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!request) throw new NotFoundException({ error_code: 'OUTBOUND_REQUEST_NOT_FOUND', message: 'Không tìm thấy đề nghị đào tạo' });
    if (request.version !== dto.expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đề nghị đã được cập nhật; hãy tải lại' });

    const unitActions = ['unit-return', 'unit-approve'];
    const officerActions = ['officer-receive', 'officer-reject', 'approve', 'start', 'complete', 'completed', 'cancel'];
    if (unitActions.includes(dto.action)) this.assertScope(user, 'training.outbound.review', request.orgUnitId);
    if (officerActions.includes(dto.action)) this.assertScope(user, dto.action === 'approve' ? 'training.outbound.review' : 'training.outbound.manage', request.orgUnitId);
    if (dto.action === 'submit' && request.requesterId !== user.id) throw new ForbiddenException({ error_code: 'REQUEST_OWNER_ONLY', message: 'Chỉ người đề nghị mới được nộp hồ sơ' });
    if (['adjust'].includes(dto.action) && request.requesterId !== user.id) throw new ForbiddenException({ error_code: 'REQUEST_OWNER_ONLY', message: 'Chỉ người đề nghị mới được cập nhật điều chỉnh' });
    if (dto.action === 'submit-result' && request.requesterId !== user.id) throw new ForbiddenException({ error_code: 'REQUEST_OWNER_ONLY', message: 'Chỉ người được cử đi học mới nộp báo cáo kết quả' });

    const transitions: Partial<Record<OutboundRequestActionDto['action'], { from: string[]; to: string }>> = {
      submit: { from: ['DRAFT', 'UNIT_RETURNED'], to: 'SUBMITTED' },
      'unit-return': { from: ['SUBMITTED'], to: 'UNIT_RETURNED' },
      'unit-approve': { from: ['SUBMITTED'], to: 'UNIT_APPROVED' },
      'officer-receive': { from: ['UNIT_APPROVED'], to: 'OFFICER_RECEIVED' },
      'officer-reject': { from: ['OFFICER_RECEIVED'], to: 'OFFICER_REJECTED' },
      approve: { from: ['OFFICER_RECEIVED'], to: 'APPROVED' },
      start: { from: ['APPROVED'], to: 'IN_PROGRESS' },
      adjust: { from: ['IN_PROGRESS'], to: 'IN_PROGRESS' },
      'submit-result': { from: ['IN_PROGRESS'], to: 'COMPLETION_PENDING' },
      complete: { from: ['IN_PROGRESS'], to: 'COMPLETION_PENDING' },
      completed: { from: ['COMPLETION_PENDING'], to: 'COMPLETED' },
      cancel: { from: ['DRAFT', 'SUBMITTED', 'UNIT_APPROVED', 'OFFICER_RECEIVED', 'APPROVED'], to: 'CANCELLED' },
    };
    const transition = transitions[dto.action];
    if (!transition || !transition.from.includes(request.status)) throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Thao tác không phù hợp trạng thái đề nghị' });
    if (['unit-return', 'officer-reject', 'cancel'].includes(dto.action) && !dto.reason?.trim()) throw new BadRequestException({ error_code: 'REASON_REQUIRED', message: 'Thao tác này cần lý do' });
    if (dto.action === 'adjust' && !dto.adjustment?.trim()) throw new BadRequestException({ error_code: 'ADJUSTMENT_REQUIRED', message: 'Cần ghi nội dung điều chỉnh hoặc gia hạn' });
    if (dto.action === 'submit-result' && (!dto.result?.trim() || !dto.evidence?.length)) throw new BadRequestException({ error_code: 'RESULT_EVIDENCE_REQUIRED', message: 'Cần báo cáo kết quả và ít nhất một minh chứng' });
    if (dto.action === 'completed' && (!request.result?.trim() && !dto.result?.trim())) throw new BadRequestException({ error_code: 'RESULT_REQUIRED', message: 'Cần xác nhận kết quả trước khi hoàn tất hồ sơ' });

    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.trainingOutboundRequest.updateMany({
        where: { id, version: dto.expectedVersion, status: request.status as any },
        data: {
          status: transition.to as any,
          version: { increment: 1 },
          reason: dto.reason ?? request.reason,
          adjustmentRequested: dto.action === 'adjust' ? dto.adjustment : request.adjustmentRequested,
          evidence: dto.evidence as Prisma.InputJsonValue | undefined ?? request.evidence as Prisma.InputJsonValue,
          result: dto.result ?? request.result,
          followUp: dto.followUp ?? request.followUp,
          followUpDueAt: dto.followUpDueAt ?? request.followUpDueAt,
          ...(dto.action === 'unit-approve' ? { unitReviewedById: user.id, unitReviewedAt: new Date() } : {}),
          ...(dto.action === 'officer-receive' ? { officerReceivedById: user.id, officerReceivedAt: new Date() } : {}),
        },
      });
      if (!changed.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đề nghị vừa được cập nhật; hãy tải lại' });
      await tx.trainingOutboundRequestHistory.create({
        data: { requestId: id, action: dto.action, fromState: request.status as any, toState: transition.to as any, actorId: user.id, reason: dto.reason ?? dto.adjustment },
      });
      await this.audit.log({ actorId: user.id, action: `training.outbound_request.${dto.action}`, entityType: 'TrainingOutboundRequest', entityId: id, meta: { from: request.status, to: transition.to, reason: dto.reason ?? dto.adjustment }, ip }, tx);
      if (dto.action === 'approve') {
        await tx.notification.create({ data: { userId: request.requesterId, title: 'Đề nghị đào tạo đã được phê duyệt', body: request.title, link: '/training' } });
      }
      if (dto.action === 'submit-result') {
        await tx.notification.create({ data: { userId: request.requesterId, title: 'Đã nộp báo cáo kết quả đào tạo', body: request.title, link: '/training' } });
      }
      if (dto.action === 'completed') {
        await tx.notification.create({ data: { userId: request.requesterId, title: 'Hồ sơ đào tạo ngoại viện đã hoàn tất', body: request.title, link: '/training' } });
      }
      return tx.trainingOutboundRequest.findUniqueOrThrow({ where: { id }, include: { history: { orderBy: { createdAt: 'asc' } } } });
    });
  }

  async listTrainingDocuments(user: AuthUser) {
    const hospital = user.grants.some((grant) => grant.permission === 'training.certificate.issue' && grant.scopeType === 'HOSPITAL');
    const unitIds = [...new Set(user.grants.filter((grant) => grant.permission === 'training.certificate.issue' && grant.scopeType === 'UNIT').map((grant) => grant.scopeId!).filter(Boolean))];
    if (hospital) return this.prisma.trainingDocument.findMany({ orderBy: { createdAt: 'desc' }, include: { deliveries: true } });
    return this.prisma.trainingDocument.findMany({
      where: { OR: [{ createdById: user.id }, { deliveries: { some: { userId: user.id } } }] },
      orderBy: { createdAt: 'desc' }, include: { deliveries: true },
    });
  }

  async createTrainingDocument(user: AuthUser, dto: TrainingDocumentCreateDto, ip?: string) {
    this.assertScope(user, 'training.certificate.issue', user.orgUnitId ?? '');
    const serialNo = `VB-DT-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    return this.prisma.$transaction(async (tx) => {
      const document = await tx.trainingDocument.create({
        data: {
          documentType: dto.documentType, title: dto.title, content: dto.content as Prisma.InputJsonValue,
          enrollmentId: dto.enrollmentId, planId: dto.planId, requestId: dto.requestId,
          serialNo, createdById: user.id,
        },
      });
      await this.audit.log({ actorId: user.id, action: 'training.document.draft', entityType: 'TrainingDocument', entityId: document.id, meta: { documentType: dto.documentType }, ip }, tx);
      return document;
    });
  }

  async trainingDocumentAction(user: AuthUser, id: string, dto: TrainingDocumentActionDto, ip?: string) {
    const document = await this.prisma.trainingDocument.findUnique({ where: { id } });
    if (!document) throw new NotFoundException({ error_code: 'TRAINING_DOCUMENT_NOT_FOUND', message: 'Không tìm thấy văn bản đào tạo' });
    const permission: Permission = dto.action === 'sign' || dto.action === 'sign-failed' || dto.action === 'return'
      ? 'decision.sign'
      : dto.action === 'publish' ? 'publication.manage' : 'training.certificate.issue';
    this.assertScope(user, permission, user.orgUnitId ?? '');
    if (document.version !== dto.expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Văn bản vừa được cập nhật; hãy tải lại' });
    if (dto.action === 'publish' && (!dto.recipientUserIds || dto.recipientUserIds.length === 0)) throw new BadRequestException({ error_code: 'RECIPIENT_REQUIRED', message: 'Cần chọn đúng người nhận phát hành' });
    const allowed: Record<TrainingDocumentActionDto['action'], string[]> = {
      'submit-sign': ['DRAFT', 'RETURNED'], sign: ['SIGN_PENDING'], 'sign-failed': ['SIGN_PENDING'],
      return: ['SIGN_PENDING'], issue: ['SIGNED'], publish: ['ISSUED'],
    };
    if (!allowed[dto.action].includes(document.status)) throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Thao tác không phù hợp trạng thái văn bản' });
    if (dto.action === 'sign-failed' && !dto.reason?.trim()) throw new BadRequestException({ error_code: 'SIGN_FAILURE_REASON_REQUIRED', message: 'Cần ghi lý do ký lỗi' });
    if (dto.action === 'return' && !dto.reason?.trim()) throw new BadRequestException({ error_code: 'RETURN_REASON_REQUIRED', message: 'Cần ghi lý do trả văn bản' });
    if (dto.action === 'sign' && (!dto.signedDocumentKey || !dto.signedDocumentSha256)) throw new BadRequestException({ error_code: 'SIGNED_DOCUMENT_REQUIRED', message: 'Cần bản ký và mã SHA-256 do nhà cung cấp ký số xác nhận' });

    return this.prisma.$transaction(async (tx) => {
      const next = dto.action === 'submit-sign' ? 'SIGN_PENDING'
        : dto.action === 'sign' ? 'SIGNED'
          : dto.action === 'sign-failed' ? 'SIGN_FAILED'
            : dto.action === 'return' ? 'RETURNED'
              : dto.action === 'issue' ? 'ISSUED' : 'PUBLISHED';
      const changed = await tx.trainingDocument.updateMany({
        where: { id, version: dto.expectedVersion, status: document.status as any },
        data: {
          status: next as any, version: { increment: 1 },
          ...(dto.action === 'sign-failed' ? { signFailureReason: dto.reason } : {}),
          ...(dto.action === 'return' ? { returnedReason: dto.reason, signFailureReason: null, signedDocumentKey: null, signedDocumentSha256: null } : {}),
          ...(dto.action === 'sign' ? { signedAt: new Date(), signedById: user.id, signedDocumentKey: dto.signedDocumentKey, signedDocumentSha256: dto.signedDocumentSha256 } : {}),
          ...(dto.action === 'issue' ? { issuedAt: new Date(), issuedById: user.id } : {}),
          ...(dto.action === 'publish' ? { publishedAt: new Date(), publishedById: user.id } : {}),
        },
      });
      if (!changed.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Văn bản vừa được cập nhật; hãy tải lại' });
      if (dto.action === 'publish') {
        await tx.trainingDocumentDelivery.createMany({
          data: dto.recipientUserIds!.map((userId) => ({ documentId: id, userId, status: 'SENT' as const })),
          skipDuplicates: true,
        });
        await tx.notification.createMany({
          data: dto.recipientUserIds!.map((userId) => ({
            userId, title: 'Văn bản đào tạo đã được phát hành',
            body: `${document.title}${document.serialNo ? ` — ${document.serialNo}` : ''}`,
            link: '/training',
          })),
        });
      }
      await this.audit.log({ actorId: user.id, action: `training.document.${dto.action}`, entityType: 'TrainingDocument', entityId: id, meta: { from: document.status, to: next, reason: dto.reason, recipients: dto.recipientUserIds }, ip }, tx);
      return tx.trainingDocument.findUniqueOrThrow({ where: { id }, include: { deliveries: true } });
    });
  }

  async markTrainingDocumentRead(user: AuthUser, id: string) {
    const delivery = await this.prisma.trainingDocumentDelivery.findFirst({
      where: { documentId: id, userId: user.id, document: { status: 'PUBLISHED' } },
    });
    if (!delivery) throw new NotFoundException({ error_code: 'DOCUMENT_RECIPIENT_ONLY', message: 'Chỉ người nhận được phát hành mới xem được văn bản này' });
    if (delivery.status === 'SENT') {
      await this.prisma.trainingDocumentDelivery.updateMany({
        where: { id: delivery.id, status: 'SENT' },
        data: { status: 'READ', readAt: new Date() },
      });
    }
    return { read: true };
  }

  async downloadTrainingDocument(user: AuthUser, id: string, ip?: string) {
    const delivery = await this.prisma.trainingDocumentDelivery.findFirst({
      where: { documentId: id, userId: user.id, document: { status: 'PUBLISHED' } },
      include: { document: true },
    });
    if (!delivery) throw new ForbiddenException({ error_code: 'DOCUMENT_RECIPIENT_ONLY', message: 'Chỉ người nhận được phát hành mới tải được văn bản này' });
    if (!delivery.document.signedDocumentKey) throw new ServiceUnavailableException({ error_code: 'SIGNED_DOCUMENT_UNAVAILABLE', message: 'Chưa có bản ký để tải' });
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, delivery.document.signedDocumentKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException({ error_code: 'INVALID_STORAGE_PATH', message: 'Đường dẫn lưu văn bản không hợp lệ' });
    let bytes: Buffer;
    try { bytes = await readFile(target); }
    catch { throw new ServiceUnavailableException({ error_code: 'SIGNED_DOCUMENT_UNAVAILABLE', message: 'Không đọc được bản ký trong kho lưu trữ' }); }
    await this.prisma.$transaction(async (tx) => {
      await tx.trainingDocumentDelivery.update({
        where: { id: delivery.id },
        data: { status: 'DOWNLOADED', readAt: delivery.readAt ?? new Date(), downloadedAt: new Date() },
      });
      await this.audit.log({
        actorId: user.id, action: 'training.document.download', entityType: 'TrainingDocument',
        entityId: id, meta: { signedDocumentSha256: delivery.document.signedDocumentSha256 }, ip,
      }, tx);
    });
    const safeTitle = delivery.document.serialNo || delivery.document.title.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
    return { bytes, filename: `${safeTitle}.bin` };
  }

  async listPrograms(user: AuthUser) {
    const managerGrants = user.grants.filter((g) => ['training.program.manage', 'training.class.manage'].includes(g.permission));
    const hospital = managerGrants.some((g) => g.scopeType === 'HOSPITAL');
    const unitIds = [...new Set(managerGrants.filter((g) => g.scopeType === 'UNIT' && g.scopeId).map((g) => g.scopeId!))];
    const where: Prisma.TrainingProgramWhereInput = hospital
      ? {}
      : { OR: [{ status: 'PUBLISHED' }, ...(unitIds.length ? [{ orgUnitId: { in: unitIds } }] : [])] };
    return this.prisma.trainingProgram.findMany({ where, include: programInclude, orderBy: [{ updatedAt: 'desc' }, { code: 'asc' }] });
  }

  async createProgram(user: AuthUser, dto: CreateProgramDto, ip?: string) {
    this.assertScope(user, 'training.program.manage', dto.orgUnitId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const program = await tx.trainingProgram.create({ data: { ...dto, code: dto.code.toUpperCase(), createdById: user.id }, include: programInclude });
        await this.audit.log({ actorId: user.id, action: 'training.program.create', entityType: 'TrainingProgram', entityId: program.id, meta: { code: program.code, orgUnitId: program.orgUnitId, registrationTarget: program.registrationTarget }, ip }, tx);
        return program;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({ error_code: 'PROGRAM_CODE_TAKEN', message: 'Mã chương trình đã được sử dụng' });
      }
      throw error;
    }
  }

  async program(user: AuthUser, id: string) {
    const program = await this.prisma.trainingProgram.findUnique({ where: { id }, include: programInclude });
    if (!program) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy chương trình đào tạo' });
    const visible = program.status === 'PUBLISHED' || this.canScope(user, 'training.program.manage', program.orgUnitId) || this.canScope(user, 'training.class.manage', program.orgUnitId);
    if (!visible) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy chương trình đào tạo' });
    return program;
  }

  async publishProgram(user: AuthUser, id: string, ip?: string) {
    const program = await this.prisma.trainingProgram.findUnique({ where: { id } });
    if (!program) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy chương trình đào tạo' });
    this.assertScope(user, 'training.program.manage', program.orgUnitId);
    if (program.status !== 'DRAFT') throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Chỉ chương trình nháp mới được công bố' });
    if (!program.registrationOpensAt || !program.registrationClosesAt || program.registrationClosesAt <= program.registrationOpensAt) {
      throw new ConflictException({ error_code: 'REGISTRATION_WINDOW_REQUIRED', message: 'Cần cấu hình đầy đủ thời gian đăng ký trước khi công bố' });
    }
    if (program.registrationTarget === 'CLASS' && !(await this.prisma.trainingClass.count({ where: { programId: id } }))) {
      throw new ConflictException({ error_code: 'CLASS_REQUIRED', message: 'Chương trình đăng ký theo lớp cần có ít nhất một lớp trước khi công bố' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.trainingProgram.update({ where: { id }, data: { status: 'PUBLISHED', version: { increment: 1 } } });
      await this.audit.log({ actorId: user.id, action: 'training.program.publish', entityType: 'TrainingProgram', entityId: id, ip }, tx);
    });
    return this.program(user, id);
  }

  async createClass(user: AuthUser, programId: string, dto: CreateClassDto, ip?: string) {
    const program = await this.prisma.trainingProgram.findUnique({ where: { id: programId } });
    if (!program) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy chương trình đào tạo' });
    this.assertScope(user, 'training.class.manage', program.orgUnitId);
    if (dto.startsAt < program.registrationOpensAt! || dto.endsAt <= dto.startsAt) {
      throw new BadRequestException({ error_code: 'CLASS_DATE_INVALID', message: 'Lịch lớp không hợp lệ' });
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.trainingClass.create({ data: { programId, ...dto, code: dto.code.toUpperCase(), createdById: user.id } });
        await this.audit.log({ actorId: user.id, action: 'training.class.create', entityType: 'TrainingClass', entityId: row.id, meta: { programId, code: row.code }, ip }, tx);
        return row;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException({ error_code: 'CLASS_CODE_TAKEN', message: 'Mã lớp đã được sử dụng trong chương trình này' });
      throw error;
    }
  }

  async openClass(user: AuthUser, classId: string, ip?: string) {
    const row = await this.classWithProgram(classId);
    this.assertScope(user, 'training.class.manage', row.program.orgUnitId);
    const now = new Date();
    if (row.program.status !== 'PUBLISHED' || row.status !== 'DRAFT' || now < row.program.registrationOpensAt! || now >= row.program.registrationClosesAt! || now >= row.startsAt) {
      throw new ConflictException({ error_code: 'CLASS_NOT_OPENABLE', message: 'Chương trình/lớp chưa ở thời điểm cho phép mở đăng ký' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.trainingClass.update({ where: { id: classId }, data: { status: 'OPEN', version: { increment: 1 } } });
      await this.audit.log({ actorId: user.id, action: 'training.class.open', entityType: 'TrainingClass', entityId: classId, ip }, tx);
    });
    return this.classWithProgram(classId);
  }

  async classAction(user: AuthUser, classId: string, action: 'start' | 'finish' | 'close', expectedVersion: number, ip?: string) {
    const row = await this.classWithProgram(classId);
    this.assertScope(user, 'training.class.manage', row.program.orgUnitId, classId);
    if (row.version !== expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Lớp vừa được cập nhật; hãy tải lại' });
    const now = new Date();
    const target = action === 'start' ? 'IN_PROGRESS' : action === 'finish' ? 'COMPLETED' : 'CLOSED';
    if ((action === 'start' && (row.status !== 'OPEN' || now < row.startsAt)) ||
        (action === 'finish' && (row.status !== 'IN_PROGRESS' || now < row.endsAt)) ||
        (action === 'close' && row.status !== 'OPEN')) {
      throw new ConflictException({ error_code: 'INVALID_TRANSITION', message: 'Lớp không ở trạng thái cho phép thao tác này' });
    }
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.trainingClass.updateMany({ where: { id: classId, version: expectedVersion, status: row.status }, data: { status: target, version: { increment: 1 } } });
      if (updated.count !== 1) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Lớp vừa được cập nhật; hãy tải lại' });
      await this.audit.log({ actorId: user.id, action: `training.class.${action}`, entityType: 'TrainingClass', entityId: classId, meta: { from: row.status, to: target }, ip }, tx);
    });
    return this.classWithProgram(classId);
  }

  async enroll(user: AuthUser, dto: EnrollDto, ip?: string) {
    const program = await this.prisma.trainingProgram.findUnique({ where: { id: dto.programId } });
    if (!program || program.status !== 'PUBLISHED') throw new NotFoundException({ error_code: 'PROGRAM_NOT_OPEN', message: 'Chương trình không mở đăng ký' });
    const now = new Date();
    if (!program.registrationOpensAt || !program.registrationClosesAt || now < program.registrationOpensAt || now >= program.registrationClosesAt) {
      throw new ConflictException({ error_code: 'REGISTRATION_CLOSED', message: 'Ngoài thời gian đăng ký đã công bố' });
    }
    let targetClass: { id: string; status: string; programId: string; startsAt: Date } | null = null;
    if (program.registrationTarget === 'CLASS') {
      if (!dto.classId) throw new BadRequestException({ error_code: 'CLASS_REQUIRED', message: 'Chọn lớp cần đăng ký' });
      targetClass = await this.prisma.trainingClass.findFirst({ where: { id: dto.classId, programId: dto.programId }, select: { id: true, status: true, programId: true, startsAt: true } });
      if (!targetClass || targetClass.status !== 'OPEN' || targetClass.startsAt <= now) throw new ConflictException({ error_code: 'CLASS_NOT_OPEN', message: 'Lớp không còn nhận đăng ký' });
    } else if (dto.classId) {
      throw new BadRequestException({ error_code: 'CLASS_NOT_ALLOWED', message: 'Chương trình đang nhận đăng ký theo chương trình, chưa chọn lớp' });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const enrollment = await tx.trainingEnrollment.create({ data: { programId: dto.programId, classId: targetClass?.id, userId: user.id } });
        const submission = await tx.submission.create({
          data: {
            ownerType: 'TRAINING_ENROLLMENT', ownerId: enrollment.id, stageCode: 'INBOUND_ENROLLMENT', versionNo: 1,
            state: 'SUBMITTED', snapshot: { programId: program.id, programCode: program.code, title: program.title, classId: targetClass?.id ?? null, applicantId: user.id },
            documentIds: [], submittedById: user.id,
          },
        });
        await tx.trainingEnrollmentHistory.create({ data: { enrollmentId: enrollment.id, action: 'submit', fromStatus: 'SUBMITTED', toStatus: 'SUBMITTED', actorId: user.id } });
        await tx.outboxEvent.create({ data: { type: 'training.enrollment.status_changed', payload: { enrollmentId: enrollment.id, submissionId: submission.id, actorId: user.id, status: 'SUBMITTED' } } });
        await this.audit.log({ actorId: user.id, action: 'training.enrollment.submit', entityType: 'TrainingEnrollment', entityId: enrollment.id, meta: { programId: program.id, classId: targetClass?.id ?? null }, ip }, tx);
        return enrollment;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException({ error_code: 'ALREADY_ENROLLED', message: 'Bạn đã đăng ký chương trình này' });
      throw error;
    }
  }

  async myEnrollments(user: AuthUser) {
    const rows = await this.prisma.trainingEnrollment.findMany({ where: { userId: user.id }, include: { program: { select: { id: true, code: true, title: true } }, class: true, evaluation: true, certificate: true }, orderBy: { createdAt: 'desc' } });
    const submissions = await this.prisma.submission.findMany({ where: { ownerType: 'TRAINING_ENROLLMENT', stageCode: 'INBOUND_ENROLLMENT', ownerId: { in: rows.map((row) => row.id) } }, orderBy: { versionNo: 'desc' }, select: { ownerId: true, state: true, receiptCode: true, submittedAt: true, receivedAt: true } });
    const latest = new Map<string, (typeof submissions)[number]>();
    for (const submission of submissions) if (!latest.has(submission.ownerId)) latest.set(submission.ownerId, submission);
    return rows.map((row) => ({
      ...row,
      latestSubmission: latest.get(row.id) ?? null,
      certificate: row.certificate ? {
        ...row.certificate,
        verifyToken: row.certificate.status === 'PUBLISHED' && row.certificate.serialNo
          ? this.certificateToken(row.certificate.serialNo, row.id) : null,
      } : null,
    }));
  }

  async listEnrollments(user: AuthUser, programId: string) {
    const program = await this.prisma.trainingProgram.findUnique({ where: { id: programId } });
    if (!program) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy chương trình' });
    this.assertScope(user, 'training.enrollment.review', program.orgUnitId);
    return this.prisma.trainingEnrollment.findMany({ where: { programId }, include: { user: { select: { id: true, fullName: true, email: true, orgUnitId: true } }, class: true, history: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'asc' } });
  }

  async receiveEnrollment(user: AuthUser, id: string, ip?: string) {
    const row = await this.enrollmentWithProgram(id);
    this.assertScope(user, 'training.enrollment.review', row.program.orgUnitId);
    if (row.status !== 'SUBMITTED') throw new ConflictException({ error_code: 'NOT_RECEIVABLE', message: 'Lần đăng ký không ở trạng thái chờ tiếp nhận' });
    return this.transition(user, row, 'receive', 'RECEIVED', ip, async (tx) => {
      const submission = await tx.submission.findFirst({ where: { ownerType: 'TRAINING_ENROLLMENT', ownerId: id, stageCode: 'INBOUND_ENROLLMENT', state: 'SUBMITTED' }, orderBy: { versionNo: 'desc' } });
      if (!submission) throw new ConflictException({ error_code: 'SUBMISSION_NOT_FOUND', message: 'Không tìm thấy hồ sơ đăng ký cần tiếp nhận' });
      const receiptCode = `DT-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const changed = await tx.submission.updateMany({ where: { id: submission.id, state: 'SUBMITTED' }, data: { state: 'RECEIVED', receiptCode, receivedAt: new Date(), receivedById: user.id } });
      if (changed.count !== 1) throw new ConflictException({ error_code: 'ALREADY_RECEIVED', message: 'Hồ sơ vừa được tiếp nhận' });
      return { receiptCode, submissionId: submission.id };
    });
  }

  async actionEnrollment(user: AuthUser, id: string, dto: EnrollmentActionDto, ip?: string) {
    const row = await this.enrollmentWithProgram(id);
    if (dto.action === 'withdraw') {
      if (row.userId !== user.id) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ đơn đăng ký được rút hồ sơ' });
      if (!['SUBMITTED', 'RECEIVED', 'RETURNED'].includes(row.status)) throw new ConflictException({ error_code: 'INVALID_TRANSITION', message: 'Không thể rút hồ sơ ở trạng thái hiện tại' });
      return this.transition(user, row, 'withdraw', 'WITHDRAWN', ip, async (tx) => {
        await tx.submission.updateMany({ where: { ownerType: 'TRAINING_ENROLLMENT', ownerId: id, stageCode: 'INBOUND_ENROLLMENT', state: { in: ['SUBMITTED', 'RECEIVED', 'RETURNED'] } }, data: { state: 'WITHDRAWN' } });
      }, dto.reason);
    }

    if (['return', 'reject', 'approve'].includes(dto.action)) this.assertScope(user, 'training.enrollment.review', row.program.orgUnitId);
    if (['enroll', 'start', 'finish'].includes(dto.action)) this.assertScope(user, 'training.class.manage', row.program.orgUnitId, row.classId ?? undefined);
    if (dto.expectedVersion !== row.version) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đăng ký vừa được cập nhật; hãy tải lại' });

    if (dto.action === 'return' || dto.action === 'reject' || dto.action === 'approve') {
      if (row.status !== 'RECEIVED') throw new ConflictException({ error_code: 'NOT_RECEIVED', message: 'Cần tiếp nhận hồ sơ trước khi xét duyệt' });
      const status = dto.action === 'return' ? 'RETURNED' : dto.action === 'reject' ? 'REJECTED' : 'APPROVED';
      return this.transition(user, row, dto.action, status, ip, async (tx) => {
        if (dto.action === 'return' || dto.action === 'reject') {
          await tx.submission.updateMany({ where: { ownerType: 'TRAINING_ENROLLMENT', ownerId: id, stageCode: 'INBOUND_ENROLLMENT', state: 'RECEIVED' }, data: { state: dto.action === 'return' ? 'RETURNED' : 'REJECTED' } });
        }
      }, dto.reason);
    }

    if (dto.action === 'enroll') {
      if (row.status !== 'APPROVED' || !row.classId) throw new ConflictException({ error_code: 'CLASS_ASSIGNMENT_REQUIRED', message: 'Cần phê duyệt và xếp lớp trước khi ghi danh' });
      return this.transition(user, row, 'enroll', 'ENROLLED', ip, async (tx) => this.reserveSeat(tx, row.programId, row.classId!));
    }
    if (dto.action === 'start') {
      if (row.status !== 'ENROLLED' || !row.classId) throw new ConflictException({ error_code: 'INVALID_TRANSITION', message: 'Chỉ học viên đã ghi danh vào lớp mới được bắt đầu học' });
      const classRow = await this.classWithProgram(row.classId);
      if (classRow.status !== 'IN_PROGRESS') throw new ConflictException({ error_code: 'CLASS_NOT_STARTED', message: 'Lớp chưa được điều phối viên bắt đầu' });
      return this.transition(user, row, 'start', 'IN_TRAINING', ip);
    }
    if (dto.action === 'finish') {
      if (row.status !== 'IN_TRAINING' || !row.classId) throw new ConflictException({ error_code: 'INVALID_TRANSITION', message: 'Chỉ học viên đang học mới được chuyển sang đánh giá' });
      const classRow = await this.classWithProgram(row.classId);
      if (classRow.status !== 'COMPLETED') throw new ConflictException({ error_code: 'CLASS_NOT_FINISHED', message: 'Lớp cần được kết thúc trước khi đánh giá học viên' });
      return this.transition(user, row, 'finish', 'EVALUATION', ip);
    }
    throw new BadRequestException({ error_code: 'ACTION_NOT_SUPPORTED', message: 'Thao tác không được hỗ trợ' });
  }

  async assignClass(user: AuthUser, id: string, classId: string, expectedVersion: number, ip?: string) {
    const row = await this.enrollmentWithProgram(id);
    this.assertScope(user, 'training.enrollment.review', row.program.orgUnitId);
    if (row.program.registrationTarget !== 'PROGRAM' || row.status !== 'APPROVED' || row.version !== expectedVersion) {
      throw new ConflictException({ error_code: 'INVALID_CLASS_ASSIGNMENT', message: 'Chỉ xếp lớp cho đăng ký chương trình đã được phê duyệt và đúng phiên bản' });
    }
    const target = await this.prisma.trainingClass.findFirst({ where: { id: classId, programId: row.programId, status: 'OPEN' } });
    if (!target) throw new NotFoundException({ error_code: 'CLASS_NOT_FOUND', message: 'Không tìm thấy lớp đang nhận học viên trong chương trình' });
    const changed = await this.prisma.$transaction(async (tx) => {
      const result = await tx.trainingEnrollment.updateMany({ where: { id, version: expectedVersion, status: 'APPROVED', classId: null }, data: { classId, version: { increment: 1 } } });
      if (result.count !== 1) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đăng ký vừa được cập nhật; hãy tải lại' });
      await this.audit.log({ actorId: user.id, action: 'training.enrollment.assign_class', entityType: 'TrainingEnrollment', entityId: id, meta: { classId }, ip }, tx);
      return tx.trainingEnrollment.findUniqueOrThrow({ where: { id }, include: { program: true, class: true } });
    });
    return changed;
  }

  async createSession(user: AuthUser, classId: string, dto: CreateSessionDto, ip?: string) {
    const row = await this.classWithProgram(classId);
    this.assertScope(user, 'training.class.manage', row.program.orgUnitId, classId);
    if (row.status !== 'OPEN' && row.status !== 'IN_PROGRESS') throw new ConflictException({ error_code: 'CLASS_NOT_ACTIVE', message: 'Chỉ thêm buổi học cho lớp đã mở' });
    if (dto.startsAt < row.startsAt || dto.endsAt > row.endsAt) throw new BadRequestException({ error_code: 'SESSION_OUTSIDE_CLASS', message: 'Buổi học phải nằm trong lịch của lớp' });
    const session = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.trainingClassSession.create({ data: { classId, ...dto, code: dto.code.toUpperCase() } });
      await this.audit.log({ actorId: user.id, action: 'training.class.session.create', entityType: 'TrainingClassSession', entityId: saved.id, meta: { classId, code: saved.code }, ip }, tx);
      return saved;
    });
    return session;
  }

  async sessions(user: AuthUser, classId: string) {
    const row = await this.classWithProgram(classId);
    const canManage = this.canScope(user, 'training.attendance.manage', row.program.orgUnitId, classId) || this.canScope(user, 'training.class.manage', row.program.orgUnitId, classId);
    if (!canManage && !await this.prisma.trainingEnrollment.findFirst({ where: { classId, userId: user.id } })) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy lớp học' });
    return this.prisma.trainingClassSession.findMany({ where: { classId }, include: { attendance: { where: { enrollment: { userId: user.id } } } }, orderBy: { startsAt: 'asc' } });
  }

  async classRoster(user: AuthUser, classId: string) {
    const row = await this.classWithProgram(classId);
    this.assertScope(user, 'training.attendance.manage', row.program.orgUnitId, classId);
    return this.prisma.trainingEnrollment.findMany({
      where: { classId, status: { in: ['ENROLLED', 'IN_TRAINING', 'EVALUATION', 'COMPLETED', 'NOT_COMPLETED', 'CERTIFIED'] } },
      include: { user: { select: { id: true, fullName: true, email: true, orgUnitId: true } }, attendance: { include: { session: { select: { id: true, code: true, startsAt: true } } }, orderBy: { recordedAt: 'desc' } }, evaluation: true, certificate: true },
      orderBy: [{ user: { fullName: 'asc' } }],
    });
  }

  async markAttendance(user: AuthUser, sessionId: string, dto: AttendanceDto, ip?: string) {
    const session = await this.prisma.trainingClassSession.findUnique({ where: { id: sessionId }, include: { class: { include: { program: true } } } });
    if (!session) throw new NotFoundException({ error_code: 'SESSION_NOT_FOUND', message: 'Không tìm thấy buổi học' });
    this.assertScope(user, 'training.attendance.manage', session.class.program.orgUnitId, session.classId);
    const enrollment = await this.prisma.trainingEnrollment.findFirst({ where: { id: dto.enrollmentId, classId: session.classId, status: { in: ['ENROLLED', 'IN_TRAINING', 'EVALUATION'] } } });
    if (!enrollment) throw new NotFoundException({ error_code: 'ENROLLMENT_NOT_FOUND', message: 'Học viên không thuộc danh sách đang học của lớp' });
    const record = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.trainingAttendance.upsert({
        where: { sessionId_enrollmentId: { sessionId, enrollmentId: enrollment.id } },
        create: { sessionId, enrollmentId: enrollment.id, status: dto.status, recordedById: user.id },
        update: { status: dto.status, recordedById: user.id },
      });
      await this.audit.log({ actorId: user.id, action: 'training.attendance.record', entityType: 'TrainingAttendance', entityId: saved.id, meta: { sessionId, enrollmentId: enrollment.id, status: dto.status }, ip }, tx);
      return saved;
    });
    return record;
  }

  async evaluate(user: AuthUser, id: string, dto: EvaluationDto, ip?: string) {
    const row = await this.enrollmentWithProgram(id);
    this.assertScope(user, 'training.evaluation.manage', row.program.orgUnitId, row.classId ?? undefined);
    if (row.status !== 'EVALUATION') throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Học viên chưa ở bước đánh giá kết quả' });
    if (row.program.minimumAttendancePercent === null || row.program.passingScore === null) throw new ConflictException({ error_code: 'COMPLETION_RULE_NOT_CONFIGURED', message: 'Chưa cấu hình điều kiện hoàn thành cho chương trình' });
    if (!row.classId) throw new ConflictException({ error_code: 'CLASS_ASSIGNMENT_REQUIRED', message: 'Chưa xếp lớp để tính chuyên cần' });
    const [totalSessions, present] = await Promise.all([
      this.prisma.trainingClassSession.count({ where: { classId: row.classId } }),
      this.prisma.trainingAttendance.count({ where: { enrollmentId: id, status: TrainingAttendanceState.PRESENT } }),
    ]);
    if (!totalSessions) throw new ConflictException({ error_code: 'NO_SESSIONS', message: 'Lớp chưa có buổi học để tổng hợp chuyên cần' });
    const attendancePercent = Math.floor((present / totalSessions) * 100);
    const passed = dto.score >= row.program.passingScore && attendancePercent >= row.program.minimumAttendancePercent;
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.trainingEvaluation.upsert({
        where: { enrollmentId: id },
        create: { enrollmentId: id, score: dto.score, comments: dto.comments, evaluatedById: user.id, attendancePercent, passed },
        update: { score: dto.score, comments: dto.comments, evaluatedById: user.id, attendancePercent, passed, evaluatedAt: new Date() },
      });
      await tx.trainingEnrollment.update({ where: { id }, data: { status: passed ? 'COMPLETED' : 'NOT_COMPLETED', version: { increment: 1 } } });
      await tx.trainingEnrollmentHistory.create({ data: { enrollmentId: id, action: 'evaluate', fromStatus: 'EVALUATION', toStatus: passed ? 'COMPLETED' : 'NOT_COMPLETED', actorId: user.id } });
      await this.audit.log({ actorId: user.id, action: 'training.evaluation.record', entityType: 'TrainingEvaluation', entityId: result.id, meta: { enrollmentId: id, score: dto.score, attendancePercent, passed }, ip }, tx);
      return result;
    });
  }

  async issueCertificate(user: AuthUser, id: string, ip?: string) {
    const row = await this.enrollmentWithProgram(id);
    this.assertScope(user, 'training.certificate.issue', row.program.orgUnitId, row.classId ?? undefined);
    const evaluation = await this.prisma.trainingEvaluation.findUnique({ where: { enrollmentId: id } });
    if (row.status !== 'COMPLETED' || !evaluation?.passed) throw new ConflictException({ error_code: 'NOT_CERTIFIABLE', message: 'Chỉ cấp chứng nhận sau khi hoàn thành đạt yêu cầu' });
    const existing = await this.prisma.trainingCertificate.findUnique({ where: { enrollmentId: id } });
    if (existing) return existing;
    const serialNo = `DT-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const verifyToken = this.certificateToken(serialNo, id);
    try {
      const certificate = await this.prisma.trainingCertificate.create({
        data: {
          enrollmentId: id, serialNo, verifyHash: createHash('sha256').update(verifyToken).digest('hex'),
          createdById: user.id, status: 'DRAFT',
        },
      });
      await this.audit.log({ actorId: user.id, action: 'training.certificate.draft', entityType: 'TrainingCertificate', entityId: certificate.id, meta: { enrollmentId: id }, ip });
      return certificate;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const duplicate = await this.prisma.trainingCertificate.findUnique({ where: { enrollmentId: id } });
        if (duplicate) return duplicate;
      }
      throw error;
    }
  }

  async certificateAction(user: AuthUser, id: string, dto: TrainingCertificateActionDto, ip?: string) {
    const certificate = await this.prisma.trainingCertificate.findUnique({
      where: { id },
      include: { enrollment: { include: { program: true, class: true, user: { select: { id: true, fullName: true, email: true } } } } },
    });
    if (!certificate) throw new NotFoundException({ error_code: 'CERTIFICATE_NOT_FOUND', message: 'Không tìm thấy chứng nhận đào tạo' });
    const { program, class: classRow } = certificate.enrollment;
    const permission = dto.action === 'mock-sign' || dto.action === 'sign-failed' || dto.action === 'return' ? 'decision.sign'
      : dto.action === 'publish' ? 'publication.manage' : 'training.certificate.issue';
    this.assertScope(user, permission, program.orgUnitId, classRow?.id);

    const idempotentStates: Partial<Record<TrainingCertificateActionDto['action'], string[]>> = {
      'submit-sign': ['SIGN_PENDING', 'SIGNED', 'ISSUED', 'PUBLISHED'],
      'mock-sign': ['SIGNED', 'ISSUED', 'PUBLISHED'],
      'sign-failed': ['SIGN_FAILED'],
      issue: ['ISSUED', 'PUBLISHED'],
      publish: ['PUBLISHED'],
    };
    if (idempotentStates[dto.action]?.includes(certificate.status)) return certificate;
    if (certificate.version !== dto.expectedVersion) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Văn bản vừa được cập nhật; hãy tải lại' });

    const allowedFrom: Record<TrainingCertificateActionDto['action'], string[]> = {
      'submit-sign': ['DRAFT', 'RETURNED', 'SIGN_FAILED'], 'mock-sign': ['SIGN_PENDING'], 'sign-failed': ['SIGN_PENDING'], return: ['SIGN_PENDING'],
      issue: ['SIGNED'], publish: ['ISSUED'],
    };
    if (!allowedFrom[dto.action].includes(certificate.status)) {
      throw new ConflictException({ error_code: 'INVALID_CERTIFICATE_STATUS', message: 'Thao tác không phù hợp trạng thái văn bản' });
    }

    if (dto.action === 'mock-sign' && process.env.NODE_ENV === 'production') {
      throw new ConflictException({ error_code: 'SIGNER_NOT_CONFIGURED', message: 'Chưa cấu hình nhà cung cấp ký số; hệ thống không cho phép ký thử trong môi trường production' });
    }
    if (dto.action === 'sign-failed') {
      if (!dto.reason?.trim()) throw new BadRequestException({ error_code: 'SIGN_FAILURE_REASON_REQUIRED', message: 'Cần ghi lý do ký lỗi' });
      await this.prisma.trainingCertificate.updateMany({
        where: { id, version: dto.expectedVersion, status: 'SIGN_PENDING' },
        data: { status: 'SIGN_FAILED', version: { increment: 1 }, returnedReason: dto.reason },
      });
      await this.audit.log({
        actorId: user.id, action: 'training.certificate.sign_failed', entityType: 'TrainingCertificate', entityId: id,
        meta: { from: certificate.status, to: 'SIGN_FAILED', reason: dto.reason }, ip,
      });
      return this.prisma.trainingCertificate.findUniqueOrThrow({ where: { id } });
    }

    if (dto.action === 'mock-sign') {
      await this.mockSignCertificate(user, certificate, dto.expectedVersion, ip);
      return this.prisma.trainingCertificate.findUniqueOrThrow({ where: { id } });
    }

    return this.prisma.$transaction(async (tx) => {
      const nextState = dto.action === 'submit-sign' ? 'SIGN_PENDING'
        : dto.action === 'return' ? 'RETURNED'
          : dto.action === 'issue' ? 'ISSUED' : 'PUBLISHED';
      const updated = await tx.trainingCertificate.updateMany({
        where: { id, version: dto.expectedVersion, status: certificate.status },
        data: {
          status: nextState,
          version: { increment: 1 },
          ...(dto.action === 'return' ? { returnedReason: dto.reason!, signedDocumentKey: null, signedDocumentSha256: null, signedAt: null, signedById: null } : {}),
          ...(dto.action === 'issue' ? { issuedAt: new Date(), issuedById: user.id } : {}),
          ...(dto.action === 'publish' ? { publishedAt: new Date(), publishedById: user.id } : {}),
        },
      });
      if (!updated.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Văn bản vừa được cập nhật; hãy tải lại' });

      if (dto.action === 'issue') {
        const enrollment = await tx.trainingEnrollment.updateMany({
          where: { id: certificate.enrollmentId, status: 'COMPLETED' },
          data: { status: 'CERTIFIED', version: { increment: 1 } },
        });
        if (!enrollment.count) throw new ConflictException({ error_code: 'ENROLLMENT_NOT_COMPLETED', message: 'Học viên không còn ở trạng thái đủ điều kiện cấp chứng nhận' });
        await tx.trainingEnrollmentHistory.create({
          data: { enrollmentId: certificate.enrollmentId, action: 'issue_certificate', fromStatus: 'COMPLETED', toStatus: 'CERTIFIED', actorId: user.id },
        });
      }

      if (dto.action === 'publish') {
        await tx.trainingCertificateDelivery.create({
          data: { certificateId: id, userId: certificate.enrollment.userId, status: 'SENT' },
        });
        await tx.notification.create({
          data: {
            userId: certificate.enrollment.userId,
            title: 'Chứng nhận đào tạo đã được phát hành',
            body: `Chứng nhận ${certificate.serialNo ?? ''} của chương trình ${program.title} đã sẵn sàng.`,
            link: '/training',
          },
        });
      }
      await this.audit.log({
        actorId: user.id, action: `training.certificate.${dto.action.replace('-', '_')}`,
        entityType: 'TrainingCertificate', entityId: id,
        meta: { enrollmentId: certificate.enrollmentId, from: certificate.status, to: nextState, reason: dto.reason },
        ip,
      }, tx);
      return tx.trainingCertificate.findUniqueOrThrow({ where: { id } });
    });
  }

  private async mockSignCertificate(
    user: AuthUser,
    certificate: TrainingCertificateForSigning,
    expectedVersion: number,
    ip?: string,
  ) {
    const signedAt = new Date();
    const signature = createHmac('sha256', env.JWT_SECRET)
      .update(`${certificate.id}:${certificate.serialNo}:${user.id}:${signedAt.toISOString()}`).digest('hex');
    const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Chứng nhận đào tạo thử nghiệm</title><body><main><h1>CHỨNG NHẬN HOÀN THÀNH ĐÀO TẠO</h1><p><strong>BẢN KÝ THỬ NGHIỆM — KHÔNG CÓ GIÁ TRỊ PHÁP LÝ</strong></p><p>Chứng nhận: ${escapeHtml(certificate.serialNo ?? '')}</p><p>Học viên: ${escapeHtml(certificate.enrollment.user.fullName)}</p><p>Chương trình: ${escapeHtml(certificate.enrollment.program.title)}</p><p>Người xác nhận thử nghiệm: ${escapeHtml(user.id)}</p><p>Thời điểm: ${signedAt.toISOString()}</p><p>Mã kiểm tra nội bộ: ${signature}</p></main></body></html>`;
    const storageKey = `training-${certificate.id}-${randomUUID()}.html`;
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu chứng nhận không hợp lệ');
    await mkdir(root, { recursive: true });
    await writeFile(target, html, { flag: 'wx', mode: 0o600 });
    try {
      await this.prisma.$transaction(async (tx) => {
        const changed = await tx.trainingCertificate.updateMany({
          where: { id: certificate.id, version: expectedVersion, status: 'SIGN_PENDING' },
          data: {
            status: 'SIGNED', version: { increment: 1 }, signedAt, signedById: user.id,
            signedDocumentKey: storageKey, signedDocumentSha256: createHash('sha256').update(html).digest('hex'),
          },
        });
        if (!changed.count) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Văn bản vừa được cập nhật; hãy tải lại' });
        await this.audit.log({
          actorId: user.id, action: 'training.certificate.mock_sign', entityType: 'TrainingCertificate', entityId: certificate.id,
          meta: { mode: 'MOCK', signedDocumentSha256: createHash('sha256').update(html).digest('hex') }, ip,
        }, tx);
      });
    } catch (error) {
      await unlink(target).catch(() => undefined);
      throw error;
    }
  }

  async verifyCertificate(serialNo: string, token: string) {
    if (!token || token.length > 100) return { valid: false };
    const certificate = await this.prisma.trainingCertificate.findUnique({ where: { serialNo }, include: { enrollment: { include: { user: { select: { fullName: true } }, program: { select: { title: true, code: true } } } } } });
    if (!certificate || certificate.status !== 'PUBLISHED' || !certificate.verifyHash) return { valid: false };
    const expectedToken = this.certificateToken(serialNo, certificate.enrollmentId);
    const provided = Buffer.from(token);
    const expected = Buffer.from(expectedToken);
    const valid = provided.length === expected.length && timingSafeEqual(provided, expected) && createHash('sha256').update(token).digest('hex') === certificate.verifyHash;
    return valid ? { valid: true, serialNo, learnerName: certificate.enrollment.user.fullName, programTitle: certificate.enrollment.program.title, programCode: certificate.enrollment.program.code, issuedAt: certificate.issuedAt } : { valid: false };
  }

  async myCertificates(user: AuthUser) {
    return this.prisma.trainingCertificateDelivery.findMany({
      where: { userId: user.id },
      include: { certificate: { include: { enrollment: { include: { program: { select: { code: true, title: true } } } } } } },
      orderBy: { sentAt: 'desc' },
    });
  }

  async markCertificateRead(user: AuthUser, id: string) {
    const delivery = await this.prisma.trainingCertificateDelivery.findFirst({ where: { certificateId: id, userId: user.id } });
    if (!delivery) throw new NotFoundException({ error_code: 'CERTIFICATE_NOT_FOUND', message: 'Không tìm thấy chứng nhận đã phát hành cho tài khoản' });
    if (delivery.status === 'SENT') {
      await this.prisma.trainingCertificateDelivery.updateMany({
        where: { id, userId: user.id, status: 'SENT' },
        data: { status: 'READ', readAt: new Date() },
      });
    }
    return { read: true };
  }

  async downloadMyCertificate(user: AuthUser, id: string, ip?: string) {
    const delivery = await this.prisma.trainingCertificateDelivery.findFirst({
      where: { certificateId: id, userId: user.id, certificate: { status: 'PUBLISHED' } },
      include: { certificate: true },
    });
    if (!delivery) throw new ForbiddenException({ error_code: 'CERTIFICATE_RECIPIENT_ONLY', message: 'Chỉ người nhận được phát hành mới có thể tải chứng nhận này' });
    const storageKey = delivery.certificate.signedDocumentKey;
    if (!storageKey) throw new ServiceUnavailableException({ error_code: 'SIGNED_DOCUMENT_UNAVAILABLE', message: 'Chưa có bản văn bản ký để tải xuống' });
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu chứng nhận không hợp lệ');
    let bytes: Buffer;
    try {
      bytes = await readFile(target);
    } catch {
      throw new ServiceUnavailableException({ error_code: 'SIGNED_DOCUMENT_UNAVAILABLE', message: 'Không đọc được bản văn bản ký trong kho lưu trữ' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.trainingCertificateDelivery.update({
        where: { id: delivery.id },
        data: { status: 'DOWNLOADED', downloadedAt: new Date(), readAt: delivery.readAt ?? new Date() },
      });
      await this.audit.log({
        actorId: user.id, action: 'training.certificate.download', entityType: 'TrainingCertificate',
        entityId: id, meta: { signedDocumentSha256: delivery.certificate.signedDocumentSha256 }, ip,
      }, tx);
    });
    return { bytes, filename: `training-certificate-${delivery.certificate.serialNo ?? id}.html` };
  }

  private certificateToken(serialNo: string, enrollmentId: string) {
    return createHmac('sha256', env.CERT_VERIFY_SECRET ?? env.JWT_SECRET).update(`${serialNo}:${enrollmentId}`).digest('base64url');
  }

  private async reserveSeat(tx: Tx, programId: string, classId: string) {
    const c = await tx.trainingClass.findUnique({ where: { id: classId }, include: { program: true } });
    if (!c || c.programId !== programId || c.status !== 'OPEN' && c.status !== 'IN_PROGRESS') throw new ConflictException({ error_code: 'CLASS_NOT_AVAILABLE', message: 'Lớp không còn nhận học viên' });
    if (c.capacity !== null) {
      const changed = await tx.trainingClass.updateMany({ where: { id: classId, enrolledCount: { lt: c.capacity } }, data: { enrolledCount: { increment: 1 } } });
      if (!changed.count) throw new ConflictException({ error_code: 'CLASS_FULL', message: 'Lớp đã đủ số lượng học viên' });
    } else await tx.trainingClass.update({ where: { id: classId }, data: { enrolledCount: { increment: 1 } } });
    if (c.program.registrationTarget === 'PROGRAM') {
      if (c.program.capacity !== null) {
        const changed = await tx.trainingProgram.updateMany({ where: { id: programId, enrolledCount: { lt: c.program.capacity } }, data: { enrolledCount: { increment: 1 } } });
        if (!changed.count) throw new ConflictException({ error_code: 'PROGRAM_FULL', message: 'Chương trình đã đủ số lượng học viên' });
      } else await tx.trainingProgram.update({ where: { id: programId }, data: { enrolledCount: { increment: 1 } } });
    }
  }

  private async transition(user: AuthUser, row: { id: string; version: number; status: TrainingEnrollmentState }, action: string, toStatus: TrainingEnrollmentState, ip: string | undefined, extra?: (tx: Tx) => Promise<Record<string, unknown> | void>, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.trainingEnrollment.updateMany({ where: { id: row.id, version: row.version, status: row.status }, data: { status: toStatus, version: { increment: 1 }, reason: reason ?? null } });
      if (updated.count !== 1) throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Đăng ký vừa được cập nhật; hãy tải lại' });
      const eventMeta = await extra?.(tx);
      await tx.trainingEnrollmentHistory.create({ data: { enrollmentId: row.id, action, fromStatus: row.status, toStatus, actorId: user.id, reason } });
      await tx.outboxEvent.create({ data: { type: 'training.enrollment.status_changed', payload: { enrollmentId: row.id, actorId: user.id, status: toStatus, ...(eventMeta ?? {}) } } });
      await this.audit.log({ actorId: user.id, action: `training.enrollment.${action}`, entityType: 'TrainingEnrollment', entityId: row.id, meta: { from: row.status, to: toStatus, reason }, ip }, tx);
      return tx.trainingEnrollment.findUniqueOrThrow({ where: { id: row.id }, include: { program: true, class: true, evaluation: true, certificate: true } });
    });
  }

  private classWithProgram(classId: string) {
    return this.prisma.trainingClass.findUnique({ where: { id: classId }, include: { program: true } }).then((row) => {
      if (!row) throw new NotFoundException({ error_code: 'CLASS_NOT_FOUND', message: 'Không tìm thấy lớp đào tạo' });
      return row;
    });
  }

  private enrollmentWithProgram(id: string) {
    return this.prisma.trainingEnrollment.findUnique({ where: { id }, include: { program: true, class: true } }).then((row) => {
      if (!row) throw new NotFoundException({ error_code: 'ENROLLMENT_NOT_FOUND', message: 'Không tìm thấy đăng ký đào tạo' });
      return row;
    });
  }
}
