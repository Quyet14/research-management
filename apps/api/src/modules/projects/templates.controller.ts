import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { can } from '../../common/permissions';
import { ProjectsService, canReviewAcceptance } from './projects.service';
import { PrismaService, Tx } from '../../common/prisma.service';
import { z } from 'zod';
import { ZodPipe } from '../../common/zod.pipe';
import { Body, ConflictException, ParseUUIDPipe, Query, BadRequestException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { AuditService } from '../../common/audit.service';
import { env } from '../../config/env';
import { ProjectFilesService, ProjectUploadedFile } from './project-files.service';

const slots = [5, 6, 7, 8, 9, 10, 11, 12];
const review = z.object({ status: z.enum(['CHANGES', 'APPROVED']), reason: z.string().trim().max(2000).optional() })
  .refine(v => v.status !== 'CHANGES' || !!v.reason, 'Nhập lý do yêu cầu sửa');
type Entry = { slot: number; ownerId: string; label?: string; submit: boolean; review: boolean; active: boolean };
const fields = { id: true, slot: true, ownerId: true, revision: true, status: true, filename: true,
  submittedAt: true, reason: true, reviewedAt: true, projectFileId: true, authorId: true } as const;

@Controller('research/templates')
export class TemplatesController {
  constructor(private projects: ProjectsService, private db: PrismaService, private files: ProjectFilesService, private audit: AuditService) {}

  private async entries(user: AuthUser, context: string, id: string, db: Tx = this.db): Promise<Entry[]> {
    const simple = (slot: number): Entry => ({ slot, ownerId: '', submit: false, review: false, active: true });
    if (context === 'admin' && user.role === 'ADMIN_TECH') return [0, ...slots].map(simple);
    if (context === 'new' && !['ADMIN_TECH', 'LEARNER'].includes(user.role) && can(user.role, 'project.create', user.grants)) return [simple(5)];
    if (!z.string().uuid().safeParse(id).success || ['ADMIN_TECH', 'LEARNER'].includes(user.role)) throw new ForbiddenException();
    if (context === 'project') {
      const p = await db.researchProject.findUniqueOrThrow({ where: { id }, include: { members: true } });
      const pi = p.members.some(m => m.userId === user.id && m.role === 'PI');
      const reviewer = !p.members.some(m => m.userId === user.id) && canReviewAcceptance(user, p) && p.status !== 'DRAFT';
      if (!pi && !reviewer) return [];
      const active = ['DRAFT','RETURNED','SUBMITTED'].includes(p.status) ? [5] :
        p.status === 'LIST_APPROVED' ? [6] : p.status === 'IN_PROGRESS' ? [9, 10] : [];
      return [5, 6, 9, 10].map(slot => ({ slot, ownerId: id, active: active.includes(slot),
        submit: pi && active.includes(slot) && p.status !== 'SUBMITTED', review: reviewer && active.includes(slot) }));
    }
    if (context !== 'council') throw new ForbiddenException();
    const c = await db.councilSession.findUniqueOrThrow({ where: { id }, include: { members: true,
      project: { include: { members: true } } } });
    if (!['PUBLISHED', 'CLOSED'].includes(c.state) || c.project.members.some(m => m.userId === user.id)) return [];
    const mine = c.members.find(m => m.reviewerId === user.id);
    const manager = user.grants.some(g => g.permission === 'research.council.manage' && (g.scopeType === 'HOSPITAL' ||
      (g.scopeType === 'UNIT' && g.scopeId === c.project.orgUnitId) || (g.scopeType === 'PROJECT' && g.scopeId === c.projectId)));
    const closed = c.state === 'CLOSED';
    const vote = c.kind === 'PROPOSAL' ? 7 : 11;
    const reviewers = closed && manager ? await db.user.findMany({
      where: { id: { in: c.members.map(m => m.reviewerId) } }, select: { id: true, fullName: true },
    }) : [];
    const rows: Entry[] = [];
    for (const m of c.members) {
      const own = m.reviewerId === user.id;
      if (own || (closed && manager)) rows.push({ slot: vote, ownerId: m.reviewerId,
        label: own ? 'Phiếu của tôi' : reviewers.find(r => r.id === m.reviewerId)?.fullName ?? 'Thành viên', active: !closed && !m.votedAt,
        submit: own && !!m.acknowledgedAt && !m.votedAt && !closed, review: manager && closed && !own });
    }
    if (manager || mine?.duty === 'SECRETARY' || mine?.duty === 'CHAIR') {
      rows.push({ slot: vote + 1, ownerId: id, active: !closed,
        submit: !closed && (manager || mine?.duty === 'SECRETARY'), review: manager || mine?.duty === 'CHAIR' });
    }
    return rows;
  }

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query('context') context: string, @Query('id') id = '') {
    if (['project', 'council'].includes(context) && !z.string().uuid().safeParse(id).success) throw new BadRequestException();
    if (context === 'project') await this.projects.get(user, id);
    const entries = await this.entries(user, context, id);
    const versions = id && entries.length && ['project','council'].includes(context)
      ? await this.db.formRevision.findMany({ where: { scopeId: id, OR: entries.map(({ slot, ownerId }) => ({ slot, ownerId })) },
        select: fields, orderBy: { revision: 'desc' } }) : [];
    const templates = await this.db.researchTemplate.findMany({ select: { slot: true, filename: true } });
    return entries.flatMap(entry => {
      const history = versions.filter(v => v.slot === entry.slot && v.ownerId === entry.ownerId);
      if (!entry.active && !history.length) return [];
      const last = history[0];
      const repeated = [9, 10].includes(entry.slot);
      return [{ ...entry, history, filename: templates.find(t => t.slot === entry.slot)?.filename,
        submit: (entry.submit && (repeated || last?.status !== 'APPROVED')) ||
          (context === 'council' && last?.status === 'CHANGES' && last.authorId === user.id),
        review: entry.review && last?.status === 'SUBMITTED' && last.authorId !== user.id }];
    });
  }

  @Post(':slot')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: env.FILE_MAX_BYTES, files: 1 } }))
  async publish(@CurrentUser() user: AuthUser, @Param('slot', ParseIntPipe) slot: number,
    @UploadedFile() input: ProjectUploadedFile | undefined) {
    if (user.role !== 'ADMIN_TECH') throw new ForbiddenException();
    if ((slot !== 0 && !slots.includes(slot)) || !input?.originalname.toLowerCase().endsWith('.docx')) {
      throw new BadRequestException('Chọn mẫu Word .docx cho bộ hồ sơ hoặc phụ lục 5–12');
    }
    return this.files.storeForm(input, ({ filename, storageKey }) => this.db.$transaction(async tx => {
      const data = { filename, storageKey, content: null, updatedBy: user.id };
      const saved = await tx.researchTemplate.upsert({
        where: { slot }, create: { slot, ...data }, update: data, select: { slot: true, filename: true },
      });
      await this.audit.log({ actorId: user.id, action: 'research.template.publish', entityType: 'ResearchTemplate', entityId: String(slot) }, tx);
      return saved;
    }));
  }

  @Get(':slot')
  async download(@CurrentUser() user: AuthUser, @Param('slot', ParseIntPipe) slot: number,
    @Query('context') context: string, @Query('id') id: string, @Res() res: Response) {
    const rows = await this.list(user, context, id);
    if (!rows.some(r => r.slot === slot && (r.active || r.submit))) throw new ForbiddenException();
    const row = await this.db.researchTemplate.findUnique({ where: { slot } });
    const bytes = row?.storageKey ? await this.files.readForm(row.storageKey) : row?.content ?
      Buffer.from(row.content) : await readFile(resolve('bvhn-2026', slot + '.docx'));
    this.send(res, row?.filename ?? (slot ? 'PL' + String(slot).padStart(2, '0') : 'BVHN-2026') + '.docx', bytes);
  }

  private send(res: Response, name: string, bytes: Buffer) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(name));
    res.type(name.toLowerCase().endsWith('.pdf') ? 'application/pdf' :
      name.toLowerCase().endsWith('.doc') ? 'application/msword' :
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document').send(bytes);
  }

  @Get(':context/:id/files/:version')
  async read(@CurrentUser() user: AuthUser, @Param('context') context: string, @Param('id', ParseUUIDPipe) id: string,
    @Param('version', ParseUUIDPipe) version: string, @Res() res: Response) {
    const rows = await this.list(user, context, id);
    if (!rows.some(row => row.history.some(v => v.id === version))) throw new NotFoundException();
    const file = await this.db.formRevision.findUniqueOrThrow({ where: { id: version } });
    await this.audit.log({ actorId: user.id, action: 'form.download', entityType: 'FormRevision', entityId: version });
    this.send(res, file.filename, await this.files.readForm(file.storageKey));
  }

  @Post(':context/:id/review/:version')
  async decide(@CurrentUser() user: AuthUser, @Param('context') context: string, @Param('id', ParseUUIDPipe) id: string,
    @Param('version', ParseUUIDPipe) version: string, @Body(new ZodPipe(review)) dto: z.infer<typeof review>) {
    const row = (await this.list(user, context, id)).find(r => r.review && r.history[0]?.id === version);
    if (!row) throw new ForbiddenException();
    if (row.slot === 5 && dto.status === 'CHANGES') {
      const project = await this.projects.get(user, id);
      if (project.status === 'SUBMITTED') {
        const reason = dto.reason?.trim() ?? '';
        if (reason.length < 3 || reason.length > 1000) throw new BadRequestException('Lý do cần từ 3 đến 1000 ký tự');
        await this.projects.act(user, id, { action: 'return', expectedVersion: project.version, reason,
          returnItems: [{ fieldPath: 'attachments', message: reason }] });
        return { status: dto.status };
      }
    }
    return this.db.$transaction(async tx => {
      if (context === 'project') await tx.$queryRaw`SELECT id FROM ResearchProject WHERE id = ${id} FOR UPDATE`;
      else await tx.$queryRaw`SELECT id FROM CouncilSession WHERE id = ${id} FOR UPDATE`;
      const where = { scopeId: id, ownerId: row.ownerId, slot: row.slot };
      const latest = await tx.formRevision.findFirst({ where, orderBy: { revision: 'desc' } });
      const access = (await this.entries(user, context, id, tx)).find(e => e.slot === row.slot && e.ownerId === row.ownerId);
      if (!access?.review || latest?.id !== version || latest.authorId === user.id) throw new ConflictException('Hồ sơ đã thay đổi');
      const changed = await tx.formRevision.updateMany({ where: { id: version, status: 'SUBMITTED' },
        data: { ...dto, reviewerId: user.id, reviewedAt: new Date() } });
      if (!changed.count) throw new ConflictException('Phiên bản đã được xử lý');
      await this.audit.log({ actorId: user.id, action: 'form.' + dto.status, entityType: 'FormRevision', entityId: version }, tx);
      return { status: dto.status };
    });
  }

  @Post(':context/:id/submit/:slot')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: env.FILE_MAX_BYTES, files: 1 } }))
  async submit(@CurrentUser() user: AuthUser, @Param('context') context: string, @Param('id', ParseUUIDPipe) id: string,
    @Param('slot', ParseIntPipe) slot: number, @UploadedFile() input: ProjectUploadedFile | undefined,
    @Body('previous') previous: string) {
    if (!input || !/\.(docx?|pdf)$/i.test(input.originalname)) throw new BadRequestException('Chọn file Word hoặc PDF');
    const entry = (await this.list(user, context, id)).find(e => e.slot === slot && e.submit);
    if (!entry) throw new ForbiddenException('Không thể nộp biểu mẫu ở giai đoạn này');
    return this.files.storeForm(input, doc => this.db.$transaction(async tx => {
      if (context === 'project') await tx.$queryRaw`SELECT id FROM ResearchProject WHERE id = ${id} FOR UPDATE`;
      else await tx.$queryRaw`SELECT id FROM CouncilSession WHERE id = ${id} FOR UPDATE`;
      const where = { scopeId: id, slot, ownerId: entry.ownerId };
      const access = (await this.entries(user, context, id, tx)).find(e => e.slot === slot && e.ownerId === entry.ownerId);
      const last = await tx.formRevision.findFirst({ where, orderBy: { revision: 'desc' } });
      if (!access || (!access.submit && !(context === 'council' && last?.status === 'CHANGES' && last.authorId === user.id))) {
        throw new ForbiddenException();
      }
      if ((last?.id ?? '') !== (previous ?? '') || (last?.status === 'APPROVED' && ![9,10].includes(slot))) {
        throw new ConflictException('Phiên bản đã thay đổi, vui lòng tải lại');
      }
      const revision = (last?.revision ?? 0) + 1;
      let projectFileId: string | undefined;
      if (context === 'project') {
        const sha256 = createHash('sha256').update(input.buffer).digest('hex');
        const originalName = 'PL' + String(slot).padStart(2, '0') + ' v' + revision + ' - ' + doc.filename.slice(-220);
        const file = await tx.projectFile.create({ data: { projectId: id, storageKey: doc.storageKey, originalName,
          mimeType: doc.mimeType, size: input.size, sha256, scanStatus: 'CLEAN', uploadedById: user.id } });
        projectFileId = file.id;
        if (slot === 6) {
          const prior = await tx.researchProposal.findFirst({ where: { projectId: id }, orderBy: { revision: 'desc' } });
          await tx.researchProposal.create({ data: { projectId: id, submittedBy: user.id, revision: (prior?.revision ?? 0) + 1,
            snapshot: { fileOnly: true, files: [{ id: file.id, originalName, sha256 }] } } });
        }
        await tx.researchProject.update({ where: { id }, data: { version: { increment: 1 } } });
      }
      const saved = await tx.formRevision.create({ data: { ...where, revision, projectFileId, authorId: user.id,
        filename: doc.filename, storageKey: doc.storageKey }, select: fields });
      await this.audit.log({ actorId: user.id, action: 'form.submit', entityType: 'FormRevision', entityId: saved.id,
        meta: { slot, revision, scopeId: id } }, tx);
      return saved;
    }));
  }
}
