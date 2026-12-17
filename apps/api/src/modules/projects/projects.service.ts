import { result, tally } from './bvhn';
import { ConflictException, ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma, ProjectStatus } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { PrismaService, Tx } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { can } from '../../common/permissions';
import { env } from '../../config/env';
import { readableFilename } from './filename';
import { BudgetDto, budgetRights, ReconcileDto, summarizeBudget } from './budget';
import { ApplicationReportDto } from './projects.dto';
import { ChangeDecisionDto, ChangeEthicsDto, ChangeFields, ProjectChangeDto } from './projects.dto';
import { ActionDto, AddMemberDto, CreateProjectDto, ListQuery, ProgressReportDto, UpdateProjectDto } from './projects.dto';
import { EDITABLE_STATUSES, TRANSITIONS, actorAllowed, allowedActions } from './workflow';
import { AcceptanceReviewDto, AcceptanceSubmissionDto, EthicsDto, ResearchProposalDto } from './projects.dto';

const TERMINAL: ProjectStatus[] = ['REJECTED', 'WITHDRAWN', 'ACCEPTED', 'NOT_ACCEPTED'];
const ETHICS_EDITABLE: ProjectStatus[] = ['DRAFT', 'RETURNED', 'SUBMITTED', 'LIST_APPROVED'];
export const ACCEPTANCE_STAGE = 'PROJECT_ACCEPTANCE';
const applicationWhere = (id: string) => ({ ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_APPLICATION' });
const changeWhere = (id: string) => ({ ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_CHANGE' });
const budgetWhere = (id: string) => ({ ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_BUDGET' });
const acceptanceWhere = (id: string) => ({ ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: ACCEPTANCE_STAGE });

export function canReviewAcceptance(user: AuthUser, project: { id: string; orgUnitId: string }) {
  if (['ADMIN_TECH', 'LEARNER'].includes(user.role)) return false;
  return user.role === 'OFFICER_NCKH' || user.grants.some((grant) => grant.permission === 'project.review' &&
    (grant.scopeType === 'HOSPITAL' || (grant.scopeType === 'UNIT' && grant.scopeId === project.orgUnitId) ||
      (grant.scopeType === 'PROJECT' && grant.scopeId === project.id)));
}

function canReviewEthics(user: AuthUser, project: { id: string; orgUnitId: string }) {
  if (user.role === 'ADMIN_TECH' || user.role === 'LEARNER') return false;
  return user.grants.some((grant) => grant.permission === 'research.ethics.manage' && (
    grant.scopeType === 'HOSPITAL' ||
    (grant.scopeType === 'UNIT' && grant.scopeId === project.orgUnitId) ||
    (grant.scopeType === 'PROJECT' && grant.scopeId === project.id)
  ));
}

const detailInclude = {
  orgUnit: { select: { id: true, code: true, name: true } },
  members: { include: { user: { select: { id: true, fullName: true, email: true } } }, orderBy: { createdAt: 'asc' } },
  submissions: { select: { id: true, version: true, submittedById: true, submittedAt: true }, orderBy: { version: 'desc' } },
  returnRequests: { select: { id: true, workflowHistoryId: true, items: true, returnedById: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
  files: { where: { scanStatus: 'CLEAN', removedAt: null }, select: { id: true, originalName: true, mimeType: true, size: true, sha256: true, uploadedById: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
} satisfies Prisma.ResearchProjectInclude;

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  /**
   * Phạm vi đọc, áp cho MỌI truy vấn (list/search/get/history/action):
   * Vai trò đọc-toàn-viện thấy hồ sơ đã nộp;
   * thành viên luôn thấy hồ sơ của mình; trưởng đơn vị thấy hồ sơ đã nộp của đơn vị mình.
   */
  private scope(user: AuthUser): Prisma.ResearchProjectWhereInput {
    const or: Prisma.ResearchProjectWhereInput[] = [{ members: { some: { userId: user.id } } }];
    const broad = user.role === 'MANAGER' || user.role === 'OFFICER_NCKH';
    const scopedProjectGrants = user.grants.filter((g) => ['project.read_all', 'project.review', 'project.approve', 'project.manage', 'research.ethics.manage', 'research.budget.manage'].includes(g.permission));
    if (broad || scopedProjectGrants.some((g) => g.scopeType === 'HOSPITAL')) or.push({ status: { not: 'DRAFT' } });
    const unitScopes = scopedProjectGrants.filter((g) => g.scopeType === 'UNIT' && g.scopeId).map((g) => g.scopeId!);
    if (unitScopes.length) or.push({ orgUnitId: { in: unitScopes }, status: { not: 'DRAFT' } });
    const projectScopes = scopedProjectGrants.filter((g) => g.scopeType === 'PROJECT' && g.scopeId).map((g) => g.scopeId!);
    if (projectScopes.length) or.push({ id: { in: projectScopes } });
    if (user.role === 'UNIT_HEAD' && user.orgUnitId) or.push({ orgUnitId: user.orgUnitId, status: { not: 'DRAFT' } });
    return { OR: or };
  }

  async create(user: AuthUser, dto: CreateProjectDto, ip?: string) {
    if (!can(user.role, 'project.create', user.grants)) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chưa được cấp quyền tạo đề tài' });
    const broadCreate = can(user.role, 'project.create') && (user.role === 'MANAGER' || user.role === 'OFFICER_NCKH');
    const canCreateUnit = user.grants.some((g) => g.permission === 'project.create' && (g.scopeType === 'HOSPITAL' || (g.scopeType === 'UNIT' && g.scopeId === dto.orgUnitId)));
    if (!broadCreate && !canCreateUnit && (!user.orgUnitId || dto.orgUnitId !== user.orgUnitId)) {
      throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ được đăng ký đề tài thuộc đơn vị của mình' });
    }
    const id = await this.prisma.$transaction(async (tx) => {
      if (dto.researchPlanId) {
        const plan = await tx.researchPlan.findFirst({ where: { id: dto.researchPlanId, state: 'PUBLISHED' }, select: { id: true } });
        if (!plan) throw new BadRequestException('Kế hoạch chưa được công bố hoặc đã được thay thế');
      }
      const sequence = await tx.projectCodeCounter.create({ data: {} });
      const code = `NCKH-${new Date().getFullYear()}-${String(sequence.id).padStart(6, '0')}`;
      const projectId = randomUUID();
      const p = await tx.researchProject.create({
        data: {
          id: projectId,
          code,
          title: dto.title,
          summary: dto.summary,
          field: dto.field,
          budget: dto.budget,
          orgUnitId: dto.orgUnitId,
          researchPlanId: dto.researchPlanId,
          createdById: user.id,
          members: { create: { userId: user.id, role: 'PI', piProjectId: projectId } },
        },
      });
      await this.audit.log({ actorId: user.id, action: 'project.create', entityType: 'ResearchProject', entityId: p.id, ip }, tx);
      return p.id;
    });
    return this.get(user, id);
  }

  async proposals(user: AuthUser, id: string) {
    await this.get(user, id);
    return this.prisma.researchProposal.findMany({ where: { projectId: id }, orderBy: { revision: 'desc' } });
  }

  async budgets(user: AuthUser, id: string) {
    const p = await this.get(user, id);
    const rights = budgetRights(user, p);
    if (!rights.manage) throw new ForbiddenException('Không có quyền xem bảng kinh phí');
    return { ...rights, rows: await this.prisma.submission.findMany({ where: budgetWhere(id), orderBy: { versionNo: 'desc' } }) };
  }

  async saveBudget(user: AuthUser, id: string, dto: BudgetDto) {
    return this.prisma.$transaction(async tx => {
      const p = await this.loadForWrite(tx, user, id);
      if (!budgetRights(user, p).manage) throw new ForbiddenException('Không có quyền lập bảng kinh phí');
      if (!['APPROVED', 'IN_PROGRESS'].includes(p.status)) throw new ConflictException('Đề tài không trong giai đoạn lập kinh phí');
      const lock = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion }, data: { version: { increment: 1 } } });
      if (!lock.count) throw this.versionConflict();
      const previous = await tx.submission.findFirst({ where: budgetWhere(id), orderBy: { versionNo: 'desc' } });
      const row = await tx.submission.create({ data: { ...budgetWhere(id), versionNo: (previous?.versionNo ?? 0) + 1,
        previousSubmissionId: previous?.id, submittedById: user.id, documentIds: [], snapshot: { lines: dto.lines, totals: summarizeBudget(dto.lines) } } });
      await this.audit.log({ actorId: user.id, entityType: 'Submission', entityId: row.id, action: 'research.budget.version' }, tx);
      return { id: row.id };
    });
  }

  async reconcileBudget(user: AuthUser, id: string, versionId: string, dto: ReconcileDto) {
    return this.prisma.$transaction(async tx => {
      const p = await this.loadForWrite(tx, user, id);
      if (!budgetRights(user, p).finance) throw new ForbiddenException('Chưa có quyền đối soát kinh phí');
      const lock = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion }, data: { version: { increment: 1 } } });
      if (!lock.count) throw this.versionConflict();
      const row = await tx.submission.findFirst({ where: budgetWhere(id), orderBy: { versionNo: 'desc' } });
      if (row?.id !== versionId || row.state !== 'SUBMITTED') throw new ConflictException('Chỉ đối soát phiên bản hiện hành chưa xác nhận');
      await tx.submission.update({ where: { id: row.id }, data: { state: 'RECEIVED', receivedAt: new Date(), receivedById: user.id,
        snapshot: { ...(row.snapshot as Prisma.JsonObject), reconciliationReference: dto.reference } } });
      await this.audit.log({ actorId: user.id, entityType: 'Submission', entityId: row.id, action: 'research.budget.reconcile' }, tx);
      return { id: row.id };
    });
  }

  async changes(user: AuthUser, id: string) {
    const p = await this.get(user, id);
    return { canReviewEthics: canReviewEthics(user, p), canDecide: ['MANAGER', 'OFFICER_NCKH'].includes(user.role), rows: await this.prisma.submission.findMany({
      where: changeWhere(id), orderBy: { versionNo: 'desc' },
    }) };
  }

  async proposeChange(user: AuthUser, id: string, dto: ProjectChangeDto) {
    this.assertCanManageProjects(user);
    return this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (!p.isPI) throw new ForbiddenException('Chỉ chủ nhiệm được đề nghị điều chỉnh');
      if (p.status !== 'IN_PROGRESS') throw new ConflictException('Đề tài không trong giai đoạn thực hiện');
      const before = { title: p.title, summary: p.summary, field: p.field, budget: p.budget?.toFixed(2) ?? null };
      const after = { title: dto.title, summary: dto.summary, field: dto.field === undefined ? before.field : dto.field,
        budget: dto.budget === undefined ? before.budget : dto.budget === null ? null : new Prisma.Decimal(dto.budget).toFixed(2) };
      let members = dto.members;
      if (dto.memberEmails) {
        const users = await tx.user.findMany({ where: { email: { in: dto.memberEmails.map(m => m.email.toLowerCase()) }, isActive: true }, select: { id: true, email: true } });
        members = dto.memberEmails.map(m => {
          const target = users.find(u => u.email.toLowerCase() === m.email.toLowerCase());
          if (!target) throw new BadRequestException('Danh sách có email không thuộc tài khoản đang hoạt động');
          return { userId: target.id, role: m.role };
        });
      }
      const roster = (rows: { userId: string; role: string }[]) => rows.map(m => m.userId + ':' + m.role).sort().join('|');
      if (dto.changeTypes.includes('MEMBERS_ROLES') !== !!members) throw new BadRequestException('Điều chỉnh thành viên phải kèm danh sách mới');
      if (members && (members.filter(m => m.role === 'PI').length !== 1 || new Set(members.map(m => m.userId)).size !== members.length))
        throw new BadRequestException('Danh sách phải có đúng một chủ nhiệm và không trùng thành viên');
      const hasStructuredChange = (members && roster(members) !== roster(p.members)) || (dto.orgUnitId && dto.orgUnitId !== p.orgUnitId) ||
        [dto.objectives, dto.methodology, dto.tasks, dto.location, dto.ethicsDetails, dto.impactDetails].some(Boolean) ||
        !!dto.milestones?.length || !!dto.outputs?.length;
      if (JSON.stringify(before) === JSON.stringify(after) && !hasStructuredChange) throw new BadRequestException('Chưa thay đổi nội dung đề tài');
      const lock = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion }, data: { version: { increment: 1 } } });
      if (!lock.count) throw this.versionConflict();
      const previous = await tx.submission.findFirst({ where: changeWhere(id), orderBy: { versionNo: 'desc' } });
      if (previous?.state === 'SUBMITTED') throw new ConflictException('Đang có đề nghị chờ quyết định');
      const file = await tx.projectFile.findFirst({ where: { id: dto.fileId, projectId: id, scanStatus: 'CLEAN', removedAt: null }, select: { id: true, originalName: true } });
      if (!file) throw new BadRequestException('Minh chứng không hợp lệ');
      const row = await tx.submission.create({ data: { ...changeWhere(id), submittedById: user.id, versionNo: (previous?.versionNo ?? 0) + 1,
        documentIds: [file.id],         snapshot: { before, after, changeTypes: dto.changeTypes,
          members, previousMembers: members ? p.members.map(m => ({ userId: m.userId, role: m.role })) : undefined,
          memberEmails: dto.memberEmails, objectives: dto.objectives, methodology: dto.methodology, tasks: dto.tasks,
          milestones: dto.milestones, outputs: dto.outputs, location: dto.location, orgUnitId: dto.orgUnitId,
          ethicsDetails: dto.ethicsDetails, impactDetails: dto.impactDetails,
          reason: dto.reason, ethicsImpact: dto.ethicsImpact, file } } });
      await this.audit.log({ actorId: user.id, action: 'project.change.request', entityType: 'Submission', entityId: row.id }, tx);
      return { id: row.id };
    });
  }

  async reviewChangeEthics(user: AuthUser, id: string, changeId: string, dto: ChangeEthicsDto) {
    return this.prisma.$transaction(async tx => {
      const p = await this.loadForWrite(tx, user, id);
      if (!canReviewEthics(user, p)) throw new ForbiddenException('Không có quyền thẩm định đạo đức của đề tài');
      const row = await tx.submission.findFirst({ where: { ...changeWhere(id), id: changeId, state: 'SUBMITTED' } });
      if (!row || p.status !== 'IN_PROGRESS') throw new ConflictException('Đề nghị không chờ xử lý');
      if (row.submittedById === user.id) throw new ForbiddenException('Không được thẩm định đề nghị của mình');
      const snapshot = row.snapshot as Prisma.JsonObject;
      if (!snapshot.ethicsImpact || snapshot.ethicsReview) throw new ConflictException('Đề nghị không chờ thẩm định đạo đức');
      const lock = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion }, data: { version: { increment: 1 } } });
      if (!lock.count) throw this.versionConflict();
      const file = await tx.projectFile.findFirst({ where: { id: dto.fileId, projectId: id, scanStatus: 'CLEAN', removedAt: null }, select: { id: true, originalName: true } });
      if (!file) throw new BadRequestException('Văn bản thẩm định không thuộc đề tài hoặc chưa được kiểm tra');
      const ethicsReview = { cleared: dto.cleared, decisionNo: dto.decisionNo, decisionDate: dto.decisionDate, file, reviewer: user.id, recordedAt: new Date().toISOString() };
      await tx.submission.update({ where: { id: changeId }, data: { snapshot: { ...snapshot, ethicsReview } } });
      await this.audit.log({ actorId: user.id, action: 'project.change.ethics', entityType: 'Submission', entityId: changeId }, tx);
      return { id: changeId };
    });
  }

  async decideChange(user: AuthUser, id: string, changeId: string, dto: ChangeDecisionDto) {
    if (!['OFFICER_NCKH', 'MANAGER'].includes(user.role)) throw new ForbiddenException('Không có quyền quyết định điều chỉnh');
    return this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      const request = await tx.submission.findFirst({ where: { ...changeWhere(id), id: changeId, state: 'SUBMITTED' } });
      if (!request || p.status !== 'IN_PROGRESS') throw new ConflictException('Không có đề nghị đang chờ xử lý');
      if (request.submittedById === user.id) throw new ForbiddenException('Không được tự duyệt đề nghị');
      const snapshot = request.snapshot as Prisma.JsonObject;
      const ethicsReview = snapshot.ethicsReview as Prisma.JsonObject | undefined;
      if (dto.approve && snapshot.ethicsImpact && ethicsReview?.cleared !== true) throw new ConflictException('Chưa có kết luận đạo đức cho phép điều chỉnh');
      const after = ChangeFields.parse(snapshot.after);
      const updated = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion, status: p.status },
        data: { ...(dto.approve ? after : {}), ...(dto.approve && typeof snapshot.orgUnitId === 'string' ? { orgUnitId: snapshot.orgUnitId } : {}), version: { increment: 1 } } });
      if (!updated.count) throw this.versionConflict();
      if (dto.approve && snapshot.members) {
        const members = ProjectChangeDto.shape.members.unwrap().parse(snapshot.members);
        if (members.filter(m => m.role === 'PI').length !== 1 || new Set(members.map(m => m.userId)).size !== members.length)
          throw new ConflictException('Danh sách thành viên không hợp lệ');
        const ids = members.map(m => m.userId);
        if (await tx.user.count({ where: { id: { in: ids }, isActive: true } }) !== members.length)
          throw new ConflictException('Có tài khoản thành viên không còn hoạt động');
        await tx.projectMember.deleteMany({ where: { projectId: id, userId: { notIn: ids } } });
        const pi = members.find(m => m.role === 'PI')!;
        await tx.projectMember.updateMany({ where: { projectId: id, role: 'PI', userId: { not: pi.userId } }, data: { role: 'MEMBER', piProjectId: null } });
        for (const m of members) {
          const data = { role: m.role, piProjectId: m.role === 'PI' ? id : null };
          await tx.projectMember.upsert({ where: { projectId_userId: { projectId: id, userId: m.userId } }, update: data, create: { projectId: id, userId: m.userId, ...data } });
        }
      }
      const decision = await tx.submission.updateMany({ where: { id: changeId, state: 'SUBMITTED' }, data: {
        state: dto.approve ? 'RECEIVED' : 'RETURNED', receivedById: user.id, receivedAt: new Date(), returnReason: dto.decision,
      } });
      if (!decision.count) throw this.versionConflict();
      await this.audit.log({ actorId: user.id, action: dto.approve ? 'project.change.approve' : 'project.change.reject', entityType: 'Submission', entityId: changeId }, tx);
      return { id: changeId };
    });
  }

  async applications(user: AuthUser, id: string) {
    const project = await this.get(user, id);
    const rows = await this.prisma.submission.findMany({ where: applicationWhere(id), orderBy: { versionNo: 'desc' } });
    return { rows, canReport: user.role !== 'ADMIN_TECH' && (project.isPI || user.role === 'OFFICER_NCKH'),
      canConfirm: canReviewAcceptance(user, project) };
  }

  async reportApplication(user: AuthUser, id: string, dto: ApplicationReportDto) {
    this.assertCanManageProjects(user);
    return this.prisma.$transaction(async (tx) => {
      const project = await this.loadForWrite(tx, user, id);
      if (!project.isPI && user.role !== 'OFFICER_NCKH') throw new ForbiddenException('Chỉ chủ nhiệm hoặc cán bộ NCKH được lập báo cáo');
      if (project.status !== 'ACCEPTED') throw new ConflictException('Chỉ báo cáo ứng dụng cho đề tài đã nghiệm thu đạt');
      const updated = await tx.researchProject.updateMany({ where: { id, version: dto.expectedVersion, status: project.status }, data: { version: { increment: 1 } } });
      if (!updated.count) throw this.versionConflict();
      const file = await tx.projectFile.findFirst({ where: { id: dto.fileId, projectId: id, scanStatus: 'CLEAN', removedAt: null }, select: { id: true, originalName: true } });
      if (!file) throw new BadRequestException('Minh chứng không thuộc đề tài hoặc chưa được kiểm tra');
      const previous = await tx.submission.findFirst({ where: applicationWhere(id), orderBy: { versionNo: 'desc' } });
      const row = await tx.submission.create({ data: { ...applicationWhere(id), submittedById: user.id,
        versionNo: (previous?.versionNo ?? 0) + 1, documentIds: [file.id],
        snapshot: { product: dto.product, site: dto.site, appliedOn: dto.appliedOn, impact: dto.impact, file } } });
      await this.audit.log({ actorId: user.id, action: 'application.submit', entityType: 'Submission', entityId: row.id }, tx);
      return { id: row.id };
    });
  }

  async confirmApplication(user: AuthUser, id: string, reportId: string) {
    return this.prisma.$transaction(async (tx) => {
      const project = await this.loadForWrite(tx, user, id);
      if (!canReviewAcceptance(user, project)) throw new ForbiddenException('Chưa được cấp quyền xác nhận');
      const result = await tx.submission.updateMany({ where: { ...applicationWhere(id), id: reportId, state: 'SUBMITTED', submittedById: { not: user.id } },
        data: { state: 'RECEIVED', receivedAt: new Date(), receivedById: user.id } });
      if (!result.count) throw new ConflictException('Báo cáo không chờ xác nhận hoặc do chính bạn lập');
      await this.audit.log({ actorId: user.id, action: 'application.confirm', entityType: 'Submission', entityId: reportId }, tx);
      return { id: reportId };
    });
  }

  async authorizeProposalFile(user: AuthUser, projectId: string, fileId: string) {
    try {
      await this.get(user, projectId);
      return;
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
    }
    const sessions = await this.prisma.councilSession.findMany({
      where: { projectId, state: { in: ['PUBLISHED', 'CLOSED'] }, members: { some: { reviewerId: user.id } },
        project: { members: { none: { userId: user.id } } } },
      select: { proposal: { select: { snapshot: true } }, acceptanceSubmission: { select: { snapshot: true } } },
    });
    const allowed = sessions.some(({ proposal, acceptanceSubmission }) => {
      const snapshot = proposal?.snapshot ?? acceptanceSubmission?.snapshot;
      if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || !Array.isArray(snapshot.files)) return false;
      return snapshot.files.some((file) => file && typeof file === 'object' && !Array.isArray(file) && file.id === fileId);
    });
    if (!allowed) throw new NotFoundException('Không tìm thấy tệp trong phạm vi được giao');
  }

  async submitProposal(user: AuthUser, id: string, dto: ResearchProposalDto) {
    this.assertCanManageProjects(user);
    return this.prisma.$transaction(async (tx) => {
      const project = await this.loadForWrite(tx, user, id);
      if (!project.isPI) throw new ForbiddenException('Chỉ chủ nhiệm được nộp đề cương chung');
      const changed = await tx.researchProject.updateMany({
        where: { id, version: dto.expectedVersion, status: 'LIST_APPROVED' }, data: { version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Đề tài đã thay đổi hoặc chưa đến bước nộp đề cương');
      const { expectedVersion, fileIds, ...content } = dto;
      const files = await tx.projectFile.findMany({
        where: { projectId: id, id: { in: fileIds }, scanStatus: 'CLEAN', removedAt: null },
        select: { id: true, originalName: true, sha256: true },
      });
      if (files.length !== new Set(fileIds).size) throw new BadRequestException('Tệp không hợp lệ hoặc không thuộc đề tài');
      const previous = await tx.researchProposal.findFirst({ where: { projectId: id }, orderBy: { revision: 'desc' } });
      const proposal = await tx.researchProposal.create({
        data: { projectId: id, revision: (previous?.revision ?? 0) + 1, submittedBy: user.id, snapshot: { ...content, files } },
      });
      await this.audit.log({ actorId: user.id, action: 'project.proposal.submit', entityType: 'ResearchProposal', entityId: proposal.id, meta: { projectId: id, expectedVersion } }, tx);
      return proposal;
    });
  }

  async acceptanceHistory(user: AuthUser, id: string) {
    const project = await this.get(user, id);
    const rows = await this.prisma.submission.findMany({ where: acceptanceWhere(id), orderBy: { versionNo: 'desc' } });
    return { rows, canReview: canReviewAcceptance(user, project), checklist: env.ACCEPTANCE_EVIDENCE_CHECKLIST };
  }

  async submitAcceptance(user: AuthUser, id: string, dto: AcceptanceSubmissionDto) {
    this.assertCanManageProjects(user);
    return this.prisma.$transaction(async (tx) => {
      const project = await this.loadForWrite(tx, user, id);
      if (!project.isPI) throw new ForbiddenException('Chỉ chủ nhiệm được nộp hồ sơ nghiệm thu');
      await this.lockAcceptanceProject(tx, id, dto.expectedVersion);
      const previous = await tx.submission.findFirst({ where: acceptanceWhere(id), orderBy: { versionNo: 'desc' } });
      if (previous && previous.state !== 'RETURNED') throw new ConflictException('Hồ sơ nghiệm thu đã được nộp; chỉ nộp lại khi được trả bổ sung');
      const proposal = await tx.researchProposal.findFirst({
        where: { projectId: id, sessions: { some: { state: 'CLOSED', kind: 'PROPOSAL' } } },
        orderBy: { revision: 'desc' }, select: { id: true, revision: true },
      });
      if (!proposal) throw new ConflictException('Chưa có phiên bản đề cương đã qua Hội đồng');
      const files = await tx.projectFile.findMany({
        where: { projectId: id, id: { in: dto.fileIds }, scanStatus: 'CLEAN', removedAt: null },
        select: { id: true, originalName: true, sha256: true },
      });
      if (files.length !== new Set(dto.fileIds).size) throw new BadRequestException('Tệp minh chứng không hợp lệ');
      if ((!dto.finalReport || !dto.outputs) && !files.some(file => /\.(docx?|pdf)$/i.test(file.originalName))) {
        throw new BadRequestException('Đính kèm báo cáo Word/PDF hoặc nhập nội dung báo cáo và sản phẩm');
      }
      const evidence = new Map(dto.checklist.map((entry) => [entry.label, entry.fileId]));
      const checklist = env.ACCEPTANCE_EVIDENCE_CHECKLIST.map((label) => {
        const file = files.find((item) => item.id === evidence.get(label));
        if (!file) throw new BadRequestException(`Thiếu minh chứng theo danh mục: ${label}`);
        return { label, fileId: file.id, originalName: file.originalName };
      });
      const row = await tx.submission.create({ data: {
        ...acceptanceWhere(id), versionNo: (previous?.versionNo ?? 0) + 1, previousSubmissionId: previous?.id,
        documentIds: files.map((file) => file.id), submittedById: user.id,
        snapshot: { finalReport: dto.finalReport ?? 'Xem báo cáo đính kèm', outputs: dto.outputs ?? 'Xem báo cáo đính kèm', proposal, files, checklist,
          members: project.members.map((member) => ({ userId: member.userId, role: member.role })) },
      } });
      await tx.researchProject.updateMany({
        where: { id, status: 'IN_PROGRESS', version: dto.expectedVersion },
        data: { status: 'ACCEPTANCE_PENDING', version: { increment: 1 } },
      });
      await this.audit.log({ actorId: user.id, action: 'project.acceptance.submit', entityType: 'Submission', entityId: row.id, meta: { projectId: id } }, tx);
      return row;
    });
  }

  async reviewAcceptance(user: AuthUser, id: string, dto: AcceptanceReviewDto) {
    this.assertCanManageProjects(user);
    return this.prisma.$transaction(async (tx) => {
      const project = await this.loadForWrite(tx, user, id);
      if (!canReviewAcceptance(user, project)) throw new ForbiddenException('Không có quyền tiếp nhận hồ sơ nghiệm thu');
      await this.lockAcceptanceProject(tx, id, dto.expectedVersion);
      const latest = await tx.submission.findFirst({ where: acceptanceWhere(id), orderBy: { versionNo: 'desc' } });
      if (!latest) throw new ConflictException({ error_code: 'ACCEPTANCE_SUBMISSION_NOT_FOUND', message: 'Không có hồ sơ nghiệm thu để tiếp nhận' });
      if (latest.state !== 'SUBMITTED') {
        throw new ConflictException({
          error_code: 'ACCEPTANCE_SUBMISSION_NOT_PENDING',
          message: latest.state === 'RECEIVED'
            ? 'Hồ sơ nghiệm thu đã được tiếp nhận ở lần nộp hiện tại'
            : 'Hồ sơ nghiệm thu không còn ở trạng thái chờ tiếp nhận',
        });
      }
      const updated = await tx.submission.update({ where: { id: latest.id }, data: dto.action === 'receive' ? {
        state: 'RECEIVED', receiptCode: `NT-${randomUUID()}`, receivedAt: new Date(), receivedById: user.id,
      } : { state: 'RETURNED', returnReason: dto.reason } });
      if (dto.action === 'receive') {
        await tx.researchProject.updateMany({
          where: { id, status: 'ACCEPTANCE_PENDING', version: dto.expectedVersion },
          data: { status: 'ACCEPTANCE_REVIEW', version: { increment: 1 } },
        });
      }
      await tx.notification.create({ data: { userId: latest.submittedById, title: dto.action === 'receive' ? 'Đã tiếp nhận hồ sơ nghiệm thu' : 'Cần bổ sung hồ sơ nghiệm thu',
        body: dto.action === 'receive' ? `Biên nhận: ${updated.receiptCode}` : dto.reason, link: `/projects/${id}` } });
      await this.audit.log({ actorId: user.id, action: `project.acceptance.${dto.action}`, entityType: 'Submission', entityId: latest.id, meta: { projectId: id } }, tx);
      return updated;
    });
  }

  private async lockAcceptanceProject(tx: Tx, id: string, expectedVersion: number) {
    const project = await tx.researchProject.findUnique({
      where: { id }, select: { id: true, version: true, status: true },
    });
    if (!project || project.version !== expectedVersion ||
      !['IN_PROGRESS', 'ACCEPTANCE_PENDING', 'ACCEPTANCE_REVIEW'].includes(project.status)) {
      throw new ConflictException('Đề tài đã thay đổi hoặc chưa ở giai đoạn thực hiện');
    }
  }

  async recordEthics(user: AuthUser, id: string, dto: EthicsDto, ip?: string) {
    this.assertCanReadBusiness(user);
    await this.prisma.$transaction(async (tx) => {
      const project = await tx.researchProject.findFirst({ where: { AND: [{ id }, this.scope(user)] }, include: { members: true } });
      if (!project) throw new NotFoundException('Không tìm thấy đề tài');
      const reviewer = canReviewEthics(user, project);
      const owner = project.members.some((member) => member.userId === user.id && member.role === 'PI');
      if (!reviewer && !(owner && dto.status === 'REQUIRED' && [null, 'REQUIRED'].includes(project.ethicsStatus))) {
        throw new ForbiddenException('Không có quyền ghi nhận kết quả thẩm định đạo đức');
      }
      const { expectedVersion, status, ...record } = dto;
      const changed = await tx.researchProject.updateMany({
        where: { id, version: expectedVersion, status: { in: ETHICS_EDITABLE } },
        data: { ethicsStatus: status, ethicsRecord: { ...record, recordedById: user.id, recordedAt: new Date().toISOString() }, version: { increment: 1 } },
      });
      if (!changed.count) throw this.versionConflict();
      await this.audit.log({ actorId: user.id, action: 'project.ethics.record', entityType: 'ResearchProject', entityId: id,
        meta: { before: project.ethicsStatus, after: status }, ip }, tx);
    });
    return this.get(user, id);
  }

  async list(user: AuthUser, q: ListQuery) {
    this.assertCanReadBusiness(user);
    const filters: Prisma.ResearchProjectWhereInput[] = [this.scope(user)];
    if (q.status) filters.push({ status: q.status });
    if (q.q) filters.push({ OR: [{ title: { contains: q.q } }, { code: { contains: q.q } }] });
    if (q.year) filters.push({ createdAt: { gte: new Date(`${q.year}-01-01T00:00:00.000Z`), lt: new Date(`${q.year + 1}-01-01T00:00:00.000Z`) } });
    if (q.field) filters.push({ field: { contains: q.field } });
    if (q.pi) filters.push({ members: { some: { role: 'PI', user: { fullName: { contains: q.pi } } } } });
    if (q.rating) filters.push({ rating: q.rating });
    const where: Prisma.ResearchProjectWhereInput = { AND: filters };

    const [total, rows] = await Promise.all([
      this.prisma.researchProject.count({ where }),
      this.prisma.researchProject.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, code: true, title: true, status: true, updatedAt: true, version: true, field: true, rating: true,
          orgUnit: { select: { name: true } },
          members: { where: { role: 'PI' }, select: { user: { select: { fullName: true } } } },
        },
      }),
    ]);
    return {
      items: rows.map(({ members, ...r }) => ({ ...r, pi: members[0]?.user.fullName ?? null })),
      total,
      page: q.page,
      pageSize: q.pageSize,
    };
  }

  async get(user: AuthUser, id: string) {
    this.assertCanReadBusiness(user);
    const p = await this.prisma.researchProject.findFirst({ where: { AND: [{ id }, this.scope(user)] }, include: detailInclude });
    if (!p) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy đề tài' }); // 404, không lộ sự tồn tại
    const latestSubmission = await this.prisma.submission.findFirst({
      where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
      orderBy: { versionNo: 'desc' },
      select: { id: true, versionNo: true, state: true, receiptCode: true, submittedAt: true, receivedAt: true },
    });
    const readOnly = user.role === 'ADMIN_TECH';
    const council = p.status === 'ACCEPTANCE_REVIEW' && !readOnly ? await this.prisma.councilSession.findFirst({
      where: { projectId: id, kind: 'ACCEPTANCE', state: 'CLOSED', acceptanceSubmission: { state: 'RECEIVED' } },
      orderBy: [{ meetingAt: 'desc' }, { id: 'desc' }], select: { members: { select: { ballot: true } } },
    }) : null;
    const isPI = !readOnly && p.members.some((m) => m.userId === user.id && m.role === 'PI');
    return {
      ...p,
      councilResult: council ? result(council.members) : null,
      files: p.files.map(file => ({ ...file, originalName: readableFilename(file.originalName) })),
      budget: p.budget?.toString() ?? null,
      isPI,
      readOnly,
      canViewBudget: budgetRights(user, { ...p, isPI }).manage,
      canReviewEthics: ETHICS_EDITABLE.includes(p.status) && canReviewEthics(user, p),
      canDeclareEthics: ETHICS_EDITABLE.includes(p.status) && isPI && [null, 'REQUIRED'].includes(p.ethicsStatus),
      editable: isPI && EDITABLE_STATUSES.includes(p.status),
      allowedActions: readOnly ? [] : allowedActions(p.status, { role: user.role, isPI, grants: user.grants }),
      latestSubmission,
      canReceiveSubmission: can(user.role, 'project.review', user.grants),
    };
  }

  async submissionHistory(user: AuthUser, id: string) {
    await this.get(user, id);
    return this.prisma.submission.findMany({
      where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
      orderBy: { versionNo: 'desc' },
    });
  }

  async receiveSubmission(user: AuthUser, id: string, ip?: string) {
    this.assertCanManageProjects(user);
    if (!can(user.role, 'project.review', user.grants)) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Không có quyền tiếp nhận hồ sơ NCKH' });
    await this.get(user, id);
    await this.prisma.$transaction(async (tx) => {
      const latest = await tx.submission.findFirst({
        where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
        orderBy: { versionNo: 'desc' },
      });
      if (!latest || latest.state !== 'SUBMITTED') throw new ConflictException({ error_code: 'SUBMISSION_NOT_RECEIVABLE', message: 'Không có lần nộp mới cần tiếp nhận' });
      const receiptCode = `NCKH-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const receivedAt = new Date();
      const changed = await tx.submission.updateMany({
        where: { id: latest.id, state: 'SUBMITTED' },
        data: { state: 'RECEIVED', receiptCode, receivedAt, receivedById: user.id },
      });
      if (changed.count !== 1) throw new ConflictException({ error_code: 'SUBMISSION_ALREADY_RECEIVED', message: 'Lần nộp vừa được tiếp nhận bởi người khác' });
      await tx.outboxEvent.create({ data: { type: 'submission.received', payload: { submissionId: latest.id, projectId: id, receiptCode, actorId: user.id } } });
      await this.audit.log({ actorId: user.id, action: 'submission.receive', entityType: 'Submission', entityId: latest.id, meta: { projectId: id, receiptCode }, ip }, tx);
    });
    return this.get(user, id);
  }

  async history(user: AuthUser, id: string) {
    await this.get(user, id);
    const rows = await this.prisma.workflowHistory.findMany({ where: { projectId: id }, orderBy: { createdAt: 'asc' } });
    const actors = await this.prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.actorId))] } }, select: { id: true, fullName: true } });
    const name = new Map(actors.map((a) => [a.id, a.fullName]));
    return rows.map((r) => ({
      id: r.id, action: r.action, label: TRANSITIONS[r.action as keyof typeof TRANSITIONS]?.label ?? r.action,
      fromStatus: r.fromStatus, toStatus: r.toStatus, reason: r.reason, createdAt: r.createdAt, actor: name.get(r.actorId) ?? '—',
    }));
  }

  async progressReports(user: AuthUser, id: string) {
    await this.get(user, id);
    return this.prisma.projectProgressReport.findMany({ where: { projectId: id }, orderBy: [{ submittedAt: 'desc' }, { period: 'desc' }] });
  }

  async submitProgressReport(user: AuthUser, id: string, dto: ProgressReportDto, ip?: string) {
    this.assertCanManageProjects(user);
    await this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (!p.isPI) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được gửi báo cáo tiến độ' });
      if (p.status !== 'IN_PROGRESS') throw new ConflictException({ error_code: 'INVALID_STATUS', message: 'Chỉ đề tài đang thực hiện mới nhận báo cáo tiến độ' });
      if (dto.fileId && !await tx.projectFile.findFirst({
        where: { id: dto.fileId, projectId: id, removedAt: null, scanStatus: 'CLEAN' }, select: { id: true },
      })) throw new BadRequestException('Tệp PL10 không thuộc hồ sơ hoặc không còn khả dụng');
      try {
        await tx.projectProgressReport.create({
          data: { projectId: id, ...dto, issues: dto.issues || null, submittedById: user.id },
        });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          throw new ConflictException({ error_code: 'DUPLICATE_PERIOD', message: 'Kỳ báo cáo này đã được gửi cho đề tài' });
        }
        throw e;
      }
      await this.audit.log({ actorId: user.id, action: 'project.progress_report.submit', entityType: 'ResearchProject', entityId: id, meta: { period: dto.period, percentComplete: dto.percentComplete }, ip }, tx);
    });
    return this.progressReports(user, id);
  }

  async update(user: AuthUser, id: string, dto: UpdateProjectDto, ip?: string) {
    this.assertCanManageProjects(user);
    const { expectedVersion, ...fields } = dto;
    await this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (!p.isPI) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được chỉnh sửa' });
      if (!EDITABLE_STATUSES.includes(p.status)) {
        throw new ConflictException({ error_code: 'NOT_EDITABLE', message: 'Hồ sơ không ở trạng thái cho phép chỉnh sửa' });
      }
      const r = await tx.researchProject.updateMany({
        where: { id, version: expectedVersion, status: p.status },
        data: { ...fields, version: { increment: 1 } },
      });
      if (r.count !== 1) throw this.versionConflict();
      await this.audit.log({ actorId: user.id, action: 'project.update', entityType: 'ResearchProject', entityId: id, meta: { fields: Object.keys(fields) }, ip }, tx);
    });
    return this.get(user, id);
  }

  /**
   * Chuyển trạng thái. Trong MỘT transaction: đổi trạng thái (khóa lạc quan) + history + outbox + audit.
   * Nếu bất kỳ bước nào lỗi, không có gì được ghi — không bao giờ có thông báo "ma" hay trạng thái không có lịch sử.
   */
  async act(user: AuthUser, id: string, dto: ActionDto, ip?: string, idempotencyKey?: string) {
    this.assertCanManageProjects(user);
    const scope = `POST:/projects/${id}/actions`;
    const key = idempotencyKey?.trim();
    if (key && (key.length < 8 || key.length > 200)) {
      throw new BadRequestException({ error_code: 'IDEMPOTENCY_KEY_INVALID', message: 'Idempotency-Key phải dài từ 8 đến 200 ký tự' });
    }
    const requestHash = key ? createHash('sha256').update(`${scope}\n${JSON.stringify(dto)}`).digest('hex') : null;
    if (key && requestHash) {
      const previous = await this.prisma.idempotencyRecord.findUnique({ where: { actorId_key: { actorId: user.id, key } } });
      if (previous) {
        if (previous.scope !== scope || previous.requestHash !== requestHash) {
          throw new ConflictException({ error_code: 'IDEMPOTENCY_KEY_REUSED', message: 'Idempotency-Key đã được dùng cho một yêu cầu khác' });
        }
        return this.get(user, id);
      }
    }
    const t = TRANSITIONS[dto.action];
    try {
      await this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (!actorAllowed(dto.action, { role: user.role, isPI: p.isPI, grants: user.grants })) {
        throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Không đủ quyền thực hiện thao tác này' });
      }
      if (!t.from.includes(p.status)) {
        throw new ConflictException({ error_code: 'INVALID_TRANSITION', message: `Không thể "${t.label}" khi hồ sơ đang ở trạng thái ${p.status}` });
      }
      if (p.version !== dto.expectedVersion) throw this.versionConflict();
      if (dto.action === 'review_acceptance') {
        const latestAcceptance = await tx.submission.findFirst({
          where: acceptanceWhere(id),
          orderBy: { versionNo: 'desc' },
          select: { id: true, state: true, versionNo: true },
        });
        if (!latestAcceptance || latestAcceptance.state !== 'RECEIVED') {
          throw new ConflictException({
            error_code: 'ACCEPTANCE_NOT_RECEIVED',
            message: 'Chỉ tiếp nhận vào trạng thái thẩm định sau khi hồ sơ nghiệm thu mới nhất được tiếp nhận và có biên nhận',
          });
        }
      }
      if (dto.action === 'approve' && !['CLEARED', 'EXEMPT'].includes(p.ethicsStatus ?? '')) {
        throw new ConflictException({ error_code: 'ETHICS_CLEARANCE_REQUIRED', message: 'Cần có kết quả thẩm định đạo đức phù hợp hoặc xác nhận không thuộc diện thẩm định' });
      }
      if (dto.action === 'approve') {
        const latestProposal = await tx.researchProposal.findFirst({
          where: { projectId: id }, orderBy: { revision: 'desc' }, select: { id: true },
        });
        const closedCouncil = latestProposal && await tx.councilSession.findFirst({
          where: { projectId: id, kind: 'PROPOSAL', proposalId: latestProposal.id, state: 'CLOSED' },
          orderBy: [{ meetingAt: 'desc' }, { id: 'desc' }],
          select: { id: true, members: { select: { ballot: true } } },
        });
        if (closedCouncil && !tally(closedCouncil.members).approved) throw new ConflictException('Cần trên 3/5 phiếu đạt');
        if (!closedCouncil) {
          throw new ConflictException({
            error_code: 'PROPOSAL_COUNCIL_REQUIRED',
            message: 'Phiên bản đề cương mới nhất phải được Hội đồng chốt biên bản trước khi phê duyệt.',
          });
        }
      }
      let acceptanceResult: Prisma.InputJsonObject | undefined;
      if (dto.action === 'accept' || dto.action === 'not_accept') {
        if (!dto.assessment) throw new BadRequestException('Cần nhập điểm và phiên bản bộ tiêu chí sử dụng khi nghiệm thu');
        if (dto.action === 'not_accept' && dto.rating) throw new BadRequestException('Hồ sơ không đạt không được xếp loại');
        const latest = await tx.submission.findFirst({ where: acceptanceWhere(id), orderBy: { versionNo: 'desc' } });
        const closed = latest?.state === 'RECEIVED' && await tx.councilSession.findFirst({
          where: { projectId: id, kind: 'ACCEPTANCE', acceptanceSubmissionId: latest.id, state: 'CLOSED' },
          orderBy: [{ meetingAt: 'desc' }, { id: 'desc' }], select: { id: true, decisionNo: true, conclusion: true, members: { select: { ballot: true } } },
        });
        if (!closed) throw new ConflictException('Hội đồng phải chốt biên bản cho đúng phiên bản hồ sơ nghiệm thu trước khi xác nhận kết quả');
        const computed = result(closed.members);
        if (!computed || dto.assessment.score !== computed.score || (dto.rating ?? null) !== computed.rating ||
            (dto.action === 'accept') !== !!computed.rating) {
          throw new BadRequestException('Điểm và xếp loại phải khớp với 5 phiếu nghiệm thu');
        }
        acceptanceResult = {
          ...dto.assessment, criteriaVersion: 'BVHN 2026 · PL11–12', averages: computed.averages, submissionId: latest.id, submissionVersion: latest.versionNo,
          councilId: closed.id, decisionNo: closed.decisionNo, conclusion: closed.conclusion,
          confirmedBy: user.id, confirmedAt: new Date().toISOString(),
        };
      }
      for (const need of t.requires ?? []) {
        if (!dto[need]) {
          throw new BadRequestException({
            error_code: 'VALIDATION_FAILED', message: 'Thiếu dữ liệu bắt buộc',
            field_errors: [{ field: need, message: need === 'reason' ? 'Cần nhập lý do' : 'Cần chọn xếp loại' }],
          });
        }
      }
      if (dto.action === 'return' && !dto.returnItems?.length) {
        throw new BadRequestException({
          error_code: 'VALIDATION_FAILED', message: 'Cần chỉ rõ trường cần bổ sung',
          field_errors: [{ field: 'returnItems', message: 'Thêm ít nhất một góp ý gắn với trường dữ liệu' }],
        });
      }
      if (['approve_list', 'approve', 'return', 'reject'].includes(dto.action)) {
        const latestSubmission = await tx.submission.findFirst({
          where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
          orderBy: { versionNo: 'desc' },
        });
        if (!latestSubmission || latestSubmission.state !== 'RECEIVED') {
          throw new ConflictException({ error_code: 'SUBMISSION_NOT_RECEIVED', message: 'Văn phòng cần ghi nhận tiếp nhận hồ sơ trước khi xử lý nghiệp vụ' });
        }
      }

      const formSlot = p.status === 'LIST_APPROVED' ? 6 : 5;
      if (['submit', 'return', 'approve_list', 'approve'].includes(dto.action)) {
        const form = await tx.formRevision.findFirst({ where: { scopeId: id, ownerId: id, slot: formSlot },
          orderBy: { revision: 'desc' } });
        if (form && dto.action !== 'return' && form.status === 'CHANGES') {
          throw new ConflictException('Cần nộp lại biểu mẫu đã được yêu cầu sửa');
        }
        if (form && dto.action !== 'submit') {
          const returned = dto.action === 'return';
          await tx.formRevision.update({ where: { id: form.id }, data: {
            status: returned ? 'CHANGES' : 'APPROVED', reviewedAt: new Date(), reviewerId: user.id,
            reason: returned ? dto.reason : form.reason,
          } });
        }
      }
      let registrationPlanId = p.researchPlanId;
      if (dto.action === 'submit' && !p.submittedAt) {
        registrationPlanId = dto.researchPlanId ?? registrationPlanId;
        const now = new Date();
        const openPlans = await tx.researchPlan.findMany({
          where: { state: 'PUBLISHED', opensAt: { lte: now }, closesAt: { gt: now }, ...(registrationPlanId ? { id: registrationPlanId } : {}) },
          select: { id: true },
          orderBy: [{ year: 'desc' }, { revision: 'desc' }],
          take: 2,
        });
        if (openPlans.length !== 1) {
          throw new ConflictException({ error_code: 'REGISTRATION_PLAN_REQUIRED', message: 'Cần chọn một kế hoạch NCKH đã công bố và đang mở đăng ký trước khi nộp' });
        }
        registrationPlanId = openPlans[0].id;
      }

      if (key && requestHash) {
        await tx.idempotencyRecord.create({
          data: { actorId: user.id, key, scope, requestHash, resourceType: 'ResearchProject', resourceId: id },
        });
      }

      const r = await tx.researchProject.updateMany({
        where: { id, version: p.version, status: p.status },
        data: {
          status: t.to,
          version: { increment: 1 },
          rating: dto.action === 'accept' ? dto.rating : null,
          ...(acceptanceResult ? { acceptanceResult } : {}),
          lastReason: dto.action === 'submit' ? null : (dto.reason ?? p.lastReason),
          ...(dto.action === 'submit' ? { submittedAt: new Date(), researchPlanId: registrationPlanId } : {}),
        },
      });
      if (r.count !== 1) throw this.versionConflict();

      if (!p.status || !t.to) {
        throw new ConflictException({
          error_code: 'INVALID_PROJECT_STATUS',
          message: 'Trạng thái đề tài không hợp lệ để ghi lịch sử chuyển trạng thái',
        });
      }

      const history = await tx.workflowHistory.create({
        data: {
          projectId: id,
          action: dto.action,
          fromStatus: p.status as ProjectStatus,
          toStatus: t.to as ProjectStatus,
          actorId: user.id,
          reason: dto.reason ?? null,
        },
      });
      if (dto.action === 'submit') {
        const previous = await tx.projectSubmissionVersion.count({ where: { projectId: id } });
        const previousSubmission = await tx.submission.findFirst({
          where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
          orderBy: { versionNo: 'desc' },
        });
        if (previousSubmission && previousSubmission.state !== 'RETURNED') {
          throw new ConflictException({ error_code: 'SUBMISSION_NOT_REVISION', message: 'Chỉ được tạo phiên bản nộp mới sau khi lần nộp trước được trả bổ sung' });
        }
        const registrationForms = await tx.formRevision.findMany({
          where: { scopeId: id, slot: 5 }, orderBy: { revision: 'desc' }, select: { projectFileId: true },
        });
        const obsolete = registrationForms.slice(1).flatMap(row => row.projectFileId ? [row.projectFileId] : []);
        const documents = await tx.projectFile.findMany({ where: { projectId: id, id: { notIn: obsolete }, scanStatus: 'CLEAN', removedAt: null }, select: { id: true } });
        const snapshot = {
          projectId: id, code: p.code, title: p.title, summary: p.summary,
          field: p.field, budget: p.budget?.toString() ?? null, orgUnitId: p.orgUnitId,
          statusAtSubmission: p.status, projectVersion: p.version,
          members: p.members.map((m) => ({ userId: m.userId, role: m.role })),
        };
        await tx.projectSubmissionVersion.create({
          data: {
            projectId: id,
            version: previous + 1,
            submittedById: user.id,
            snapshot,
          },
        });
        await tx.submission.create({
          data: {
            ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION',
            versionNo: (previousSubmission?.versionNo ?? 0) + 1, state: 'SUBMITTED', snapshot,
            documentIds: documents.map((document) => document.id), submittedById: user.id,
            previousSubmissionId: previousSubmission?.id,
          },
        });
      }
      if (dto.action === 'return' && dto.returnItems) {
        await tx.projectReturnRequest.create({
          data: { projectId: id, workflowHistoryId: history.id, returnedById: user.id, items: dto.returnItems },
        });
      }
      if (dto.action === 'return' || dto.action === 'reject') {
        const latestSubmission = await tx.submission.findFirst({
          where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION' },
          orderBy: { versionNo: 'desc' }, select: { id: true },
        });
        if (latestSubmission) await tx.submission.update({ where: { id: latestSubmission.id }, data: { state: dto.action === 'return' ? 'RETURNED' : 'REJECTED' } });
      }
      if (dto.action === 'withdraw') {
        await tx.submission.updateMany({
          where: { ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'PROJECT_REGISTRATION', state: { in: ['SUBMITTED', 'RECEIVED'] } },
          data: { state: 'WITHDRAWN' },
        });
      }
      await tx.outboxEvent.create({
        data: {
          type: 'project.status_changed',
          payload: { projectId: id, code: p.code, title: p.title, action: dto.action, from: p.status, to: t.to, actorId: user.id, reason: dto.reason ?? null },
        },
      });
      await this.audit.log({ actorId: user.id, action: `project.${dto.action}`, entityType: 'ResearchProject', entityId: id, meta: { from: p.status, to: t.to }, ip }, tx);
      });
    } catch (error) {
      if (key && requestHash && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const previous = await this.prisma.idempotencyRecord.findUnique({ where: { actorId_key: { actorId: user.id, key } } });
        if (previous) {
          if (previous.scope !== scope || previous.requestHash !== requestHash) {
            throw new ConflictException({ error_code: 'IDEMPOTENCY_KEY_REUSED', message: 'Idempotency-Key đã được dùng cho một yêu cầu khác' });
          }
          return this.get(user, id);
        }
      }
      throw error;
    }
    return this.get(user, id);
  }

  async addMember(user: AuthUser, id: string, dto: AddMemberDto, ip?: string) {
    this.assertCanManageProjects(user);
    await this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (p.version !== dto.expectedVersion) throw this.versionConflict();
      if (!p.isPI) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được thêm thành viên' });
      if (!EDITABLE_STATUSES.includes(p.status)) throw new ConflictException({ error_code: 'NOT_EDITABLE', message: 'Sau khi nộp hồ sơ, thay đổi thành viên cần thực hiện qua đề nghị điều chỉnh' });
      const target = await tx.user.findFirst({ where: { email: dto.email.toLowerCase(), isActive: true }, select: { id: true } });
      if (!target) throw new NotFoundException({ error_code: 'USER_NOT_FOUND', message: 'Không tìm thấy người dùng với email này' });
      const exists = await tx.projectMember.findUnique({ where: { projectId_userId: { projectId: id, userId: target.id } } });
      if (exists) throw new ConflictException({ error_code: 'ALREADY_MEMBER', message: 'Người này đã là thành viên' });
      const updated = await tx.researchProject.updateMany({
        where: { id, version: dto.expectedVersion, status: p.status },
        data: { version: { increment: 1 } },
      });
      if (updated.count !== 1) throw this.versionConflict();
      await tx.projectMember.create({ data: { projectId: id, userId: target.id, role: 'MEMBER' } });
      await this.audit.log({ actorId: user.id, action: 'project.add_member', entityType: 'ResearchProject', entityId: id, meta: { userId: target.id }, ip }, tx);
    });
    return this.get(user, id);
  }

  async removeMember(user: AuthUser, id: string, memberId: string, expectedVersion: number, ip?: string) {
    this.assertCanManageProjects(user);
    await this.prisma.$transaction(async (tx) => {
      const p = await this.loadForWrite(tx, user, id);
      if (!p.isPI) throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được loại thành viên' });
      if (!EDITABLE_STATUSES.includes(p.status)) throw new ConflictException({ error_code: 'NOT_EDITABLE', message: 'Sau khi nộp hồ sơ, thay đổi thành viên cần thực hiện qua đề nghị điều chỉnh' });
      const member = await tx.projectMember.findFirst({ where: { id: memberId, projectId: id, role: 'MEMBER' }, select: { id: true, userId: true } });
      if (!member) throw new NotFoundException({ error_code: 'MEMBER_NOT_FOUND', message: 'Không tìm thấy thành viên có thể loại khỏi nhóm' });
      const updated = await tx.researchProject.updateMany({
        where: { id, version: expectedVersion, status: p.status },
        data: { version: { increment: 1 } },
      });
      if (updated.count !== 1) throw this.versionConflict();
      await tx.projectMember.delete({ where: { id: member.id } });
      await this.audit.log({ actorId: user.id, action: 'project.remove_member', entityType: 'ResearchProject', entityId: id, meta: { userId: member.userId }, ip }, tx);
    });
    return this.get(user, id);
  }

  private async loadForWrite(tx: Tx, user: AuthUser, id: string) {
    const p = await tx.researchProject.findFirst({ where: { AND: [{ id }, this.scope(user)] }, include: { members: true } });
    if (!p) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy đề tài' });
    return { ...p, isPI: p.members.some((m) => m.userId === user.id && m.role === 'PI') };
  }

  private versionConflict() {
    return new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Hồ sơ vừa được người khác cập nhật. Hãy tải lại trang và thử lại.' });
  }

  private assertCanManageProjects(user: AuthUser) {
    if (user.role === 'ADMIN_TECH') {
      throw new ForbiddenException({ error_code: 'READ_ONLY', message: 'Tài khoản quản trị kỹ thuật chỉ được xem hồ sơ đề tài' });
    }
  }

  private assertCanReadBusiness(user: AuthUser) {
    if (user.role === 'ADMIN_TECH') {
      throw new ForbiddenException({ error_code: 'BUSINESS_DATA_FORBIDDEN', message: 'Tài khoản quản trị kỹ thuật không có quyền truy cập hồ sơ nghiệp vụ' });
    }
  }
}
