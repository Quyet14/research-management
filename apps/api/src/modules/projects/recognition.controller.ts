import { Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post, Res, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash } from 'crypto';
import { Response } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { CurrentUser } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { AuditService } from '../../common/audit.service';
import { PrismaService, Tx } from '../../common/prisma.service';
import { ZodPipe } from '../../common/zod.pipe';

const stage = (id: string) => ({ ownerType: 'RESEARCH_PROJECT', ownerId: id, stageCode: 'RECOGNITION' });
const command = z.object({ action: z.enum(['draft','submit','return','sign','issue','publish','archive']), expectedVersion: z.number().int().positive(),
  decisionNo: z.string().trim().min(1).max(100).optional(), reason: z.string().trim().min(3).max(500).optional() });
const transitions = {
  DRAFT: ['submit'], SIGN_PENDING: ['return','sign'], RETURNED: ['draft'], SIGNED: ['issue'], ISSUED: ['publish'], PUBLISHED: ['archive'], ARCHIVED: [],
} as Record<string, string[]>;
type Snapshot = { state: string; document: { code: string; title: string; rating: string; decisionNo: string; conclusion: string; members: { userId: string; name: string; role: string }[] };
  reason?: string; signedPdf?: string; signedAt?: string; signedBy?: string; signedDigest?: string;
  issuedAt?: string; publishedAt?: string; archivedAt?: string;
  publicationRecipients?: { userId: string; status: 'SENT' | 'READ' | 'DOWNLOADED'; sentAt: string; readAt?: string; downloadedAt?: string }[] };

@Controller('projects/:id/recognition')
export class RecognitionController {
  constructor(private db: PrismaService, private audit: AuditService) {}

  private async context(db: Tx, id: string, user: AuthUser) {
    const p = await db.researchProject.findUnique({ where: { id }, include: { members: { include: { user: { select: { fullName: true } } }, orderBy: { id: 'asc' } } } });
    if (!p || !['ACCEPTED','RECOGNIZED','ARCHIVED'].includes(p.status) || !p.rating) throw new NotFoundException('Chưa có kết quả nghiệm thu đạt');
    const result = p.acceptanceResult as Prisma.JsonObject | null;
    const secretary = typeof result?.councilId === 'string' && !!await db.councilAssignment.findFirst({ where: {
      sessionId: result.councilId, session: { projectId: id, state: 'CLOSED' }, reviewerId: user.id, duty: 'SECRETARY',
    } });
    const director = user.role === 'MANAGER' && user.grants.some(g => g.permission === 'decision.sign' &&
      (g.scopeType === 'HOSPITAL' || (g.scopeType === 'PROJECT' && g.scopeId === id) || (g.scopeType === 'UNIT' && g.scopeId === p.orgUnitId)));
    const row = await db.submission.findFirst({ where: stage(id), orderBy: { versionNo: 'desc' } });
    const snap = row?.snapshot as Snapshot | undefined;
    const recipient = !!snap?.document.members.some(m => m.userId === user.id);
    if (!secretary && !director && !recipient && !p.members.some(m => m.userId === user.id)) throw new ForbiddenException();
    const state = snap?.state;
    const actions = (state ? transitions[state] ?? [] : ['draft']).filter(a => ['return','sign'].includes(a) ? director : secretary);
    return { p, result, row, snap, recipient, actions, secretary, director };
  }

  @Get()
  async detail(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const c = await this.context(this.db, id, u);
    const released = ['PUBLISHED','ARCHIVED'].includes(c.snap?.state ?? '');
    const visible = c.secretary || c.director || (released && c.recipient);
    if (c.recipient && released && c.row && c.snap) {
      await this.db.$transaction(async tx => {
        const recipients = c.snap!.publicationRecipients?.map(item =>
          item.userId === u.id && !item.readAt
            ? { ...item, status: 'READ' as const, readAt: new Date().toISOString() }
            : item) ?? [];
        await tx.submission.update({ where: { id: c.row!.id }, data: { snapshot: { ...c.snap!, publicationRecipients: recipients } } });
      });
    }
    return { version: c.p.version, actions: c.actions, state: visible ? c.snap?.state : null,
      document: visible ? c.snap?.document : null, reason: visible ? c.snap?.reason : null, downloadable: released && c.recipient,
      publicationRecipients: c.secretary || c.director ? c.snap?.publicationRecipients : undefined };
  }

  @Get('pdf')
  async pdf(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const { snap, recipient, row } = await this.context(this.db, id, u);
    if (!recipient || !snap?.signedPdf || !['PUBLISHED','ARCHIVED'].includes(snap.state) || !row) throw new ForbiddenException();
    await this.db.submission.update({ where: { id: row.id }, data: { snapshot: {
      ...snap,
      publicationRecipients: snap.publicationRecipients?.map(item => item.userId === u.id
        ? { ...item, status: 'DOWNLOADED', downloadedAt: new Date().toISOString() }
        : item),
    } } });
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="quyet-dinh-cong-nhan.pdf"', 'Cache-Control': 'private, no-store' });
    res.send(Buffer.from(snap.signedPdf, 'base64'));
  }

  @Post()
  async act(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(command)) dto: z.infer<typeof command>) {
    let signedPdf: string | undefined;
    let signedDigest: string | undefined;
    if (dto.action === 'sign') {
      const c = await this.context(this.db, id, u);
      if (!c.actions.includes('sign') || !c.snap || !c.row || c.p.version !== dto.expectedVersion) throw new ConflictException('Không thể ký phiên bản này');
      const signed = await this.sign(c.row.id, c.snap.document, u.id);
      signedPdf = signed.pdf;
      signedDigest = signed.digest;
    }
    return this.db.$transaction(async tx => {
      const c = await this.context(tx, id, u);
      if (!c.actions.includes(dto.action)) throw new ForbiddenException('Không thể thực hiện thao tác ở trạng thái hiện tại');
      const statusWhere: Prisma.ResearchProjectWhereInput = dto.action === 'issue'
        ? { status: 'ACCEPTED' }
        : dto.action === 'archive' || dto.action === 'publish'
          ? { status: 'RECOGNIZED' }
          : { status: { in: ['ACCEPTED','RECOGNIZED','ARCHIVED'] } };
      const statusUpdate: Prisma.ResearchProjectUpdateManyMutationInput = dto.action === 'issue'
        ? { status: 'RECOGNIZED', version: { increment: 1 } }
        : dto.action === 'archive'
          ? { status: 'ARCHIVED', version: { increment: 1 } }
          : { version: { increment: 1 } };
      const lock = await tx.researchProject.updateMany({
        where: { id, ...statusWhere, version: dto.expectedVersion },
        data: statusUpdate,
      });
      if (!lock.count) throw new ConflictException('Hồ sơ đã thay đổi');
      const now = new Date().toISOString();
      if (dto.action === 'draft') {
        if (!dto.decisionNo) throw new ConflictException('Thiếu số quyết định');
        const document = { code: c.p.code, title: c.p.title, rating: c.p.rating!, decisionNo: dto.decisionNo,
          conclusion: String(c.result?.conclusion ?? ''), members: c.p.members.map(m => ({ userId: m.userId, name: m.user.fullName, role: m.role })) };
        await tx.submission.create({ data: { ...stage(id), versionNo: (c.row?.versionNo ?? 0) + 1, previousSubmissionId: c.row?.id,
          submittedById: u.id, snapshot: { state: 'DRAFT', document }, documentIds: [] } });
      } else {
        if (!c.snap || !c.row) throw new ConflictException();
        const next = { ...c.snap };
        switch (dto.action) {
          case 'submit': next.state = 'SIGN_PENDING'; break;
          case 'return':
            if (!dto.reason) throw new ConflictException('Thiếu lý do trả lại');
            next.state = 'RETURNED'; next.reason = dto.reason; break;
          case 'sign': next.state = 'SIGNED'; next.signedPdf = signedPdf!; next.signedAt = now; next.signedBy = u.id; next.signedDigest = signedDigest; break;
          case 'issue':
            next.state = 'ISSUED'; next.issuedAt = now;
            break;
          case 'publish':
            next.state = 'PUBLISHED'; next.publishedAt = now;
            next.publicationRecipients = [...new Set(next.document.members.map(m => m.userId))].map(userId => ({
              userId, status: 'SENT', sentAt: now,
            }));
            await tx.notification.createMany({ data: [...new Set(next.document.members.map(m => m.userId))].map(userId => ({
              userId, title: 'Quyết định công nhận kết quả', body: next.document.code + ' · ' + next.document.decisionNo,
              link: '/api/v1/projects/' + id + '/recognition/pdf',
            })) }); break;
          case 'archive': next.state = 'ARCHIVED'; next.archivedAt = now; break;
        }
        await tx.submission.update({ where: { id: c.row.id }, data: { snapshot: next } });
      }
      await this.audit.log({ actorId: u.id, action: 'recognition.' + dto.action, entityType: 'ResearchProject', entityId: id }, tx);
      return { ok: true };
    });
  }

  private async sign(id: string, document: Snapshot['document'], signerId: string) {
    if (!env.RECOGNITION_SIGN_URL || !env.RECOGNITION_SIGN_TOKEN) throw new ServiceUnavailableException('Chưa cấu hình dịch vụ ký. Quyết định vẫn chờ ký.');
    const payload = JSON.stringify(document);
    const digest = createHash('sha256').update(payload).digest('hex');
    try {
      const response = await fetch(env.RECOGNITION_SIGN_URL, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
        headers: { authorization: 'Bearer ' + env.RECOGNITION_SIGN_TOKEN, 'content-type': 'application/json', 'idempotency-key': id },
        body: JSON.stringify({ id, digest, payload, signerId }) });
      if (!response.ok) throw new Error();
      const signed = z.object({ verified: z.literal(true), id: z.literal(id), digest: z.literal(digest), signerId: z.literal(signerId),
        pdf: z.string().min(8).max(2_000_000), pdfSha256: z.string().length(64) }).parse(await response.json());
      const bytes = Buffer.from(signed.pdf, 'base64');
      if (bytes.subarray(0, 5).toString() !== '%PDF-' || createHash('sha256').update(bytes).digest('hex') !== signed.pdfSha256) throw new Error();
      return { pdf: signed.pdf, digest: signed.digest };
    } catch { throw new ServiceUnavailableException('Không nhận được bản ký đã xác minh. Quyết định vẫn chờ ký.'); }
  }
}
