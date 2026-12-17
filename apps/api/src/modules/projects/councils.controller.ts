import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ProjectFilesService, ProjectUploadedFile } from './project-files.service';
import { Res, UploadedFile, UseInterceptors, Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { marks, decision, result, tally } from './bvhn';
import { z } from 'zod';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { CurrentUser } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { ZodPipe } from '../../common/zod.pipe';
import { env } from '../../config/env';
import { createHash } from 'node:crypto';
import { verifyCouncilSignature } from './council-signature';
import { ACCEPTANCE_STAGE } from './projects.service';

const manage = 'research.council.manage';
const sign = 'decision.sign';
const publish = 'publication.manage';
function configuredVotes(kind: string) {
  return (kind === 'ACCEPTANCE' ? env.COUNCIL_ACCEPTANCE_MIN_VOTES : env.COUNCIL_PROPOSAL_MIN_VOTES)
    ?? env.COUNCIL_MIN_SUBMITTED_VOTES;
}
const member = z.object({ email: z.string().trim().email().max(254), duty: z.enum(['CHAIR', 'SECRETARY', 'REVIEWER', 'MEMBER']) });
const proposal = z.object({
  projectId: z.string().uuid(),
  kind: z.enum(['PROPOSAL', 'ACCEPTANCE']),
  meetingAt: z.coerce.date(),
  decisionNo: z.string().trim().min(1).max(100),
  members: z.array(member).min(3).max(30),
}).refine((dto) => dto.members.filter((row) => row.duty === 'CHAIR').length === 1 &&
  dto.members.filter((row) => row.duty === 'SECRETARY').length === 1 &&
  new Set(dto.members.map((row) => row.email.toLowerCase())).size === dto.members.length,
{ path: ['members'], message: 'Cần đúng một chủ tịch, một thư ký và danh sách không trùng người' });

const expectedVersion = z.number().int().positive();
const action = z.discriminatedUnion('action', [
  z.object({ action: z.literal('submit'), expectedVersion }),
  z.object({ action: z.literal('record_signature'), expectedVersion, signedReference: z.string().trim().min(3).max(250) }),
  z.object({ action: z.literal('mock_sign'), expectedVersion }),
  z.object({ action: z.literal('publish'), expectedVersion }),
  z.object({ action: z.literal('vote'), expectedVersion, formId: z.string().uuid().optional(), ballot: z.union([marks, decision]), comment: z.string().trim().min(3).max(10000) }),
  z.object({ action: z.literal('close'), expectedVersion, formId: z.string().uuid().optional(), present: z.number().int().min(1).max(30).optional(), conclusion: z.string().trim().min(3).max(10000) }),
]);

@Controller('research/councils')
export class CouncilsController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService, private readonly files: ProjectFilesService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const grants = this.grants(user);
    const projectIds = grants.flatMap((grant) => grant.scopeType === 'PROJECT' && grant.scopeId ? [grant.scopeId] : []);
    const unitIds = grants.flatMap((grant) => grant.scopeType === 'UNIT' && grant.scopeId ? [grant.scopeId] : []);
    const rows = await this.db.councilSession.findMany({
      where: grants.some((grant) => grant.scopeType === 'HOSPITAL') ? {} : { OR: [
        { projectId: { in: projectIds } }, { project: { orgUnitId: { in: unitIds } } },
        { state: { in: ['PUBLISHED', 'CLOSED'] }, members: { some: { reviewerId: user.id } },
          project: { members: { none: { userId: user.id } } } },
      ] },
      include: { project: { select: { id: true, orgUnitId: true, code: true, title: true } }, members: true,
        documents: { select: { id: true, authorId: true, kind: true, filename: true } },
        proposal: { select: { revision: true, snapshot: true } },
        acceptanceSubmission: { select: { versionNo: true, snapshot: true } } },
      orderBy: [{ meetingAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(({ members, documents, ...row }) => ({
      documents: documents.filter(doc => doc.authorId === user.id || (row.state === 'CLOSED' &&
        (this.has(user, manage, row.project) || (doc.kind === 'close' && members.some(m => m.reviewerId === user.id))))),
      summary: row.state !== 'CLOSED' ? null : row.kind === 'ACCEPTANCE' ? result(members) : tally(members),
      ...row, minimumVotes: row.minimumVotes ?? configuredVotes(row.kind), canManage: this.has(user, manage, row.project), canSign: this.has(user, sign, row.project),
      canMockSign: this.has(user, sign, row.project) && env.NODE_ENV !== 'production' && env.COUNCIL_SIGNATURE_MOCK_ENABLED,
      canPublish: this.has(user, publish, row.project),
      members: members.filter((item) => item.reviewerId === user.id || this.has(user, manage, row.project))
        .map((item) => ({
          ...item,
          ballot: item.reviewerId === user.id || row.state === 'CLOSED' ? item.ballot : null,
          comment: item.reviewerId === user.id || row.state === 'CLOSED' ? item.comment : null,
          mine: item.reviewerId === user.id,
        })),
    }));
  }

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(proposal)) dto: z.infer<typeof proposal>) {
    const project = await this.db.researchProject.findUnique({ where: { id: dto.projectId }, include: { members: true } });
    if (!project || !this.has(user, manage, project)) throw new NotFoundException('Không tìm thấy đề tài trong phạm vi được cấp');
    if (dto.kind === 'ACCEPTANCE' && dto.members.length !== 5) throw new ConflictException('Nghiệm thu cần đúng 5 thành viên');
    const minimumVotes = dto.kind === 'ACCEPTANCE' ? 5 : configuredVotes(dto.kind);
    if (dto.members.length < minimumVotes) {
      throw new ConflictException('Số thành viên nhỏ hơn số phiếu tối thiểu đã cấu hình');
    }
    if (dto.kind === 'PROPOSAL' && project.status !== 'LIST_APPROVED') {
      throw new ConflictException('Đề tài chưa ở giai đoạn phù hợp để thành lập hội đồng này');
    }
    if (dto.kind === 'ACCEPTANCE' && !['IN_PROGRESS', 'ACCEPTANCE_PENDING', 'ACCEPTANCE_REVIEW'].includes(project.status)) {
      throw new ConflictException('Đề tài chưa ở giai đoạn phù hợp để thành lập hội đồng nghiệm thu');
    }
    if (dto.meetingAt <= new Date()) throw new ConflictException('Lịch họp phải ở thời điểm tương lai');
    const emails = dto.members.map((row) => row.email.toLowerCase());
    return this.db.$transaction(async (tx) => {
      const submitted = dto.kind === 'PROPOSAL' ? await tx.researchProposal.findFirst({
        where: { projectId: dto.projectId }, orderBy: { revision: 'desc' }, select: { id: true },
      }) : null;
      if (dto.kind === 'PROPOSAL' && !submitted) throw new ConflictException('Chủ nhiệm cần nộp đề cương trước khi lập Hội đồng');
      const acceptance = dto.kind === 'ACCEPTANCE' ? await tx.submission.findFirst({
        where: { ownerType: 'RESEARCH_PROJECT', ownerId: dto.projectId, stageCode: ACCEPTANCE_STAGE },
        orderBy: { versionNo: 'desc' }, select: { id: true, state: true },
      }) : null;
      if (dto.kind === 'ACCEPTANCE' && acceptance?.state !== 'RECEIVED') {
        throw new ConflictException('Cần tiếp nhận phiên bản hồ sơ nghiệm thu mới nhất trước khi lập Hội đồng');
      }
      const reviewers = await tx.user.findMany({ where: { email: { in: emails }, isActive: true, role: { notIn: ['LEARNER', 'ADMIN_TECH'] } } });
      const conflicted = new Set(project.members.map((row) => row.userId));
      if (reviewers.length !== emails.length || reviewers.some((row) => conflicted.has(row.id))) {
        throw new ConflictException('Có tài khoản không hợp lệ hoặc người được phân công là thành viên đề tài');
      }
      const row = await tx.councilSession.create({ data: {
        projectId: dto.projectId, decisionNo: dto.decisionNo, kind: dto.kind, meetingAt: dto.meetingAt, minimumVotes, proposalId: submitted?.id,
        acceptanceSubmissionId: acceptance?.id,
        members: { create: reviewers.map((reviewer) => ({ reviewerId: reviewer.id, duty: dto.members[emails.indexOf(reviewer.email)].duty })) },
      } });
      await this.audit.log({ actorId: user.id, action: 'research.council.create', entityType: 'CouncilSession', entityId: row.id }, tx);
      return row;
    });
  }

  @Post(':id/acknowledge')
  acknowledge(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    if (['ADMIN_TECH', 'LEARNER'].includes(user.role)) throw new ForbiddenException('Không có quyền xác nhận quyết định hội đồng');
    return this.db.$transaction(async (tx) => {
      const assignment = await tx.councilAssignment.findFirst({
        where: { sessionId: id, reviewerId: user.id, session: { state: { in: ['PUBLISHED', 'CLOSED'] } } },
      });
      if (!assignment) throw new NotFoundException('Không tìm thấy quyết định đã phát hành cho tài khoản này');
      const acknowledgedAt = new Date();
      const changed = await tx.councilAssignment.updateMany({
        where: { id: assignment.id, acknowledgedAt: null }, data: { acknowledgedAt },
      });
      if (changed.count) await this.audit.log({ actorId: user.id, action: 'research.council.acknowledge',
        entityType: 'CouncilAssignment', entityId: assignment.id, meta: { sessionId: id } }, tx);
      return tx.councilAssignment.findUnique({ where: { id: assignment.id }, select: { acknowledgedAt: true } });
    });
  }

  @Get(':id/documents/:docId')
  async document(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Param('docId', ParseUUIDPipe) docId: string, @Res() res: Response) {
    const session = (await this.list(user)).find(s => s.id === id);
    if (!session?.documents.some(doc => doc.id === docId)) throw new NotFoundException();
    const doc = await this.db.councilDocument.findUniqueOrThrow({ where: { id: docId } });
    const bytes = await this.files.readForm(doc.storageKey);
    await this.audit.log({ actorId: user.id, action: 'research.council.download', entityType: 'CouncilDocument', entityId: docId });
    res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(doc.filename));
    res.type(doc.mimeType).send(bytes);
  }

  @Post(':id/actions')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: env.FILE_MAX_BYTES, files: 1 } }))
  async act(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(z.preprocess(value => {
      if (value && typeof value === 'object' && 'payload' in value && typeof value.payload === 'string') {
        try { return JSON.parse(value.payload); } catch { return null; }
      }
      return value;
    }, action))) dto: z.infer<typeof action>, @UploadedFile() file?: ProjectUploadedFile) {
    if (['ADMIN_TECH', 'LEARNER'].includes(user.role)) throw new ForbiddenException('Không có quyền xử lý hội đồng');
    let signatureVerifiedAt: Date | null = null;
    if (dto.action === 'record_signature') {
      if (/^mock:/i.test(dto.signedReference)) throw new ConflictException('Không thể nhập chữ ký thử như văn bản ký bên ngoài');
      const session = await this.db.councilSession.findUnique({ where: { id }, include: { project: { select: { id: true, orgUnitId: true } } } });
      if (!session || !this.has(user, sign, session.project)) throw new NotFoundException('Không tìm thấy hội đồng trong phạm vi ký');
      const canVerifyExisting = session.state === 'SIGNED' && !session.signatureVerifiedAt;
      if ((!canVerifyExisting && session.state !== 'PENDING_SIGNATURE') || session.version !== dto.expectedVersion) throw new ConflictException('Phiên hội đồng không còn chờ ký hoặc đã thay đổi');
      signatureVerifiedAt = await verifyCouncilSignature(session, dto.signedReference);
    }
    const apply = (document?: { filename: string; storageKey: string; mimeType: string }) => this.db.$transaction(async (tx) => {
      const row = await tx.councilSession.findUnique({
        where: { id }, include: { project: { include: { members: true } }, members: true },
      });
      if (!row) throw new NotFoundException('Không tìm thấy hội đồng');
      const assignment = row.members.find((item) => item.reviewerId === user.id);
      const permission = dto.action === 'record_signature' || dto.action === 'mock_sign' ? sign : dto.action === 'publish' ? publish : manage;
      if (dto.action === 'vote' ? !assignment : !this.has(user, permission, row.project)) throw new ForbiddenException('Không có quyền trong phạm vi hội đồng');
      if (dto.action === 'mock_sign' && (env.NODE_ENV === 'production' || !env.COUNCIL_SIGNATURE_MOCK_ENABLED)) {
        throw new ForbiddenException('Chức năng ký thử chưa được bật cho môi trường này');
      }
      const from = { submit: 'DRAFT', record_signature: 'PENDING_SIGNATURE', mock_sign: 'PENDING_SIGNATURE', publish: 'SIGNED', vote: 'PUBLISHED', close: 'PUBLISHED' }[dto.action];
      const to = { submit: 'PENDING_SIGNATURE', record_signature: 'SIGNED', mock_sign: 'SIGNED', publish: 'PUBLISHED', vote: 'PUBLISHED', close: 'CLOSED' }[dto.action];
      if (dto.action === 'publish') {
        if (env.NODE_ENV === 'production' && !row.signatureVerifiedAt) {
          throw new ConflictException('Quyết định chưa được cổng ký số xác minh');
        }
        if (row.signedReference?.startsWith('MOCK:') && (env.NODE_ENV === 'production' || !env.COUNCIL_SIGNATURE_MOCK_ENABLED)) {
          throw new ConflictException('Không thể phát hành quyết định sử dụng chữ ký thử trong môi trường này');
        }
        const conflicts = new Set(row.project.members.map((item) => item.userId));
        if (row.members.some((item) => conflicts.has(item.reviewerId))) throw new ConflictException('Danh sách hội đồng có thành viên của đề tài');
      }
      if (dto.action === 'vote' && (assignment?.votedAt || row.project.members.some((item) => item.userId === user.id))) {
        throw new ConflictException('Phiếu đã nộp hoặc người đánh giá có xung đột lợi ích');
      }
      if (dto.action === 'vote' && !assignment?.acknowledgedAt) {
        throw new ConflictException('Cần xác nhận đã nhận quyết định trước khi nộp phiếu');
      }
      const minimumVotes = row.minimumVotes ?? configuredVotes(row.kind);
      if (dto.action === 'vote' && (row.kind === 'ACCEPTANCE') !== Array.isArray(dto.ballot)) {
        throw new ConflictException('Phiếu không đúng loại hội đồng');
      }
      if (dto.action === 'close' && row.kind === 'ACCEPTANCE' && !result(row.members)) {
        throw new ConflictException('Cần 5 phiếu hợp lệ theo Phụ lục 11');
      }
      if (dto.action === 'close' && row.kind === 'PROPOSAL' &&
          (dto.present !== tally(row.members).total || dto.present < minimumVotes)) {
        throw new ConflictException('Số phiếu PL07 hợp lệ phải bằng số thành viên có mặt và đủ mức tối thiểu');
      }
      if (dto.action === 'close' && row.members.filter((item) => item.votedAt).length < minimumVotes) {
        throw new ConflictException(`Cần tối thiểu ${minimumVotes} phiếu theo cấu hình để chốt biên bản`);
      }
      const changed = await tx.councilSession.updateMany({
        where: { id, state: dto.action === 'record_signature' && row.state === 'SIGNED' && !row.signatureVerifiedAt ? 'SIGNED' : from, version: dto.expectedVersion },
        data: { state: to, version: { increment: 1 },
          ...(dto.action === 'record_signature' ? { signedReference: dto.signedReference, signatureVerifiedAt } : {}),
          ...(dto.action === 'mock_sign' ? { signedReference: `MOCK:${createHash('sha256').update(JSON.stringify([row.id, row.decisionNo, row.version, user.id])).digest('hex')}` } : {}),
          ...(dto.action === 'close' ? { conclusion: row.kind === 'PROPOSAL'
            ? 'PL08 · Có mặt: ' + dto.present + ' · Đạt: ' + tally(row.members).passed + '\n' + dto.conclusion
            : dto.conclusion } : {}),
        },
      });
      if (!changed.count) throw new ConflictException('Phiên hội đồng đã thay đổi hoặc không ở trạng thái phù hợp');
      if (dto.action === 'vote' && assignment) {
        await tx.councilAssignment.update({ where: { id: assignment.id }, data: { ballot: dto.ballot, comment: dto.comment, votedAt: new Date() } });
      }
      if (dto.action === 'publish') {
        await tx.notification.createMany({ data: row.members.map((item) => ({
          userId: item.reviewerId, title: 'Quyết định hội đồng đã phát hành', body: `Quyết định ${row.decisionNo} về đề tài ${row.project.code}`, link: '/councils',
        })) });
      }
      await this.audit.log({ actorId: user.id, action: `research.council.${dto.action}`, entityType: 'CouncilSession', entityId: id }, tx);
      if ((dto.action === 'vote' || dto.action === 'close') && dto.formId) {
        const slot = (row.kind === 'PROPOSAL' ? 7 : 11) + (dto.action === 'close' ? 1 : 0);
        const form = await tx.formRevision.findFirst({
          where: { scopeId: id, slot, ownerId: dto.action === 'vote' ? user.id : id }, orderBy: { revision: 'desc' },
        });
        if (!form || form.id !== dto.formId || form.status === 'CHANGES') throw new ConflictException('Kiểm tra lại phiên bản biểu mẫu');
        const mimeType = /\.pdf$/i.test(form.filename) ? 'application/pdf' : /\.doc$/i.test(form.filename)
          ? 'application/msword' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        document = { storageKey: form.storageKey, filename: form.filename, mimeType };
      }
      if (document) await tx.councilDocument.create({ data: { ...document, sessionId: id, authorId: user.id, kind: dto.action } });
      return { state: to, version: dto.expectedVersion + 1 };
    });
    if (!file) return apply();
    if (!['vote', 'close'].includes(dto.action) || !/\.(docx?|pdf)$/i.test(file.originalname)) {
      throw new ConflictException('Chỉ đính kèm bản Word/PDF khi nộp phiếu hoặc biên bản');
    }
    return this.files.storeForm(file, apply);
  }

  private grants(user: AuthUser) {
    return ['ADMIN_TECH', 'LEARNER'].includes(user.role) ? [] : user.grants.filter((grant) => [manage, sign, publish].includes(grant.permission));
  }

  private has(user: AuthUser, permission: string, project: { id: string; orgUnitId: string }) {
    return this.grants(user).some((grant) => grant.permission === permission &&
      (grant.scopeType === 'HOSPITAL' || (grant.scopeType === 'UNIT' && grant.scopeId === project.orgUnitId) ||
        (grant.scopeType === 'PROJECT' && grant.scopeId === project.id)));
  }
}
