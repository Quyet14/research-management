import { Body, ConflictException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post, Query, Req, Res, ServiceUnavailableException, UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { CurrentUser, Public } from '../../common/decorators';
import { env } from '../../config/env';
import { PrismaService } from '../../common/prisma.service';
import { ZodPipe } from '../../common/zod.pipe';
import { ProjectFilesService } from '../projects/project-files.service';

const province = z.object({ code: z.string().trim().regex(/^[A-Za-z0-9-]{1,40}$/), name: z.string().trim().min(2).max(200) });
const organization = province.extend({
  provinceId: z.string().uuid(), name: z.string().trim().min(2).max(250), contact: z.string().trim().max(250).optional(),
});
const demand = z.object({
  organizationId: z.string().uuid(), year: z.number().int().min(2000).max(9999),
  topic: z.string().trim().min(3).max(250), objectives: z.string().trim().min(3).max(10000),
  expectedCount: z.number().int().min(1).max(1000000), durationHours: z.number().int().min(1).max(10000),
  budget: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/).optional(),
});
const review = z.object({ status: z.enum(['APPROVED', 'REJECTED']), note: z.string().trim().min(3).max(2000) });
const program = z.object({
  demandId: z.string().uuid(), title: z.string().trim().min(3).max(250), venue: z.string().trim().min(2).max(250),
  startsAt: z.coerce.date(), endsAt: z.coerce.date(), capacity: z.number().int().min(1).max(1000000),
}).refine((row) => row.endsAt > row.startsAt, { path: ['endsAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu' });
const speaker = z.object({
  fullName: z.string().trim().min(2).max(200),
  jobTitle: z.string().trim().max(200).optional(),
  organization: z.string().trim().max(250).optional(),
  email: z.string().trim().email().max(254).optional(),
});
const outreachSession = z.object({
  title: z.string().trim().min(3).max(250),
  topic: z.string().trim().min(3).max(10000),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  venue: z.string().trim().max(250).optional(),
  speakerIds: z.array(z.string().uuid()).max(50).default([]),
}).refine((row) => row.endsAt > row.startsAt, { path: ['endsAt'], message: 'Giờ kết thúc phải sau giờ bắt đầu' })
  .refine((row) => new Set(row.speakerIds).size === row.speakerIds.length, { path: ['speakerIds'], message: 'Không chọn trùng báo cáo viên' });
const materialFile = z.object({
  sessionId: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(250),
  description: z.string().trim().max(5000).optional(),
});
const budgetLine = z.object({
  category: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(500),
  plannedAmount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/),
});
const budgetReconciliation = z.object({
  actualAmount: z.string().regex(/^\d{1,16}(\.\d{1,2})?$/),
  referenceNo: z.string().trim().min(1).max(100),
});

const nominee = z.object({ personCode: z.string().trim().regex(/^[A-Za-z0-9._-]{1,60}$/), fullName: z.string().trim().min(2).max(200) });
const version = z.number().int().positive();
const result = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('attendance'), status: z.enum(['PRESENT', 'ABSENT', 'EXCUSED']), expectedVersion: version }),
  z.object({ kind: z.literal('evaluation'), status: z.enum(['PASSED', 'FAILED']), notes: z.string().trim().min(3).max(3000), expectedVersion: version }),
]);
const rosterPermissions = ['outreach.registration.manage', 'outreach.attendance.manage', 'outreach.evaluation.manage', 'outreach.certificate.issue'];
const materialPermissions = [...rosterPermissions, 'outreach.program.manage'];

interface OutreachUploadedFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Controller('outreach')
export class OutreachController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService, private readonly files: ProjectFilesService) {}

  @Get('directory')
  directory(@CurrentUser() user: AuthUser) {
    const where = this.organizationScope(user);
    return this.db.outreachProvince.findMany({
      where: this.hasHospital(user, 'outreach.directory.manage') ? { active: true } : { active: true, organizations: { some: where } },
      include: { organizations: { where, orderBy: { name: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  @Post('provinces')
  createProvince(@CurrentUser() user: AuthUser, @Body(new ZodPipe(province)) dto: z.infer<typeof province>) {
    this.assertDirectoryManager(user);
    return this.db.$transaction(async (tx) => {
      const row = await tx.outreachProvince.create({ data: { ...dto, code: dto.code.toUpperCase() } });
      await this.audit.log({ actorId: user.id, action: 'outreach.province.create', entityType: 'OutreachProvince', entityId: row.id }, tx);
      return row;
    });
  }

  @Post('organizations')
  createOrganization(@CurrentUser() user: AuthUser, @Body(new ZodPipe(organization)) dto: z.infer<typeof organization>) {
    this.assertDirectoryManager(user);
    return this.db.$transaction(async (tx) => {
      const region = await tx.outreachProvince.findFirst({ where: { id: dto.provinceId, active: true } });
      if (!region) throw new NotFoundException('Không tìm thấy địa phương đang hoạt động');
      const row = await tx.outreachOrganization.create({ data: { ...dto, code: dto.code.toUpperCase() } });
      await this.audit.log({ actorId: user.id, action: 'outreach.organization.create', entityType: 'OutreachOrganization', entityId: row.id }, tx);
      return row;
    });
  }

  @Get('demands')
  listDemands(@CurrentUser() user: AuthUser) {
    return this.db.outreachDemand.findMany({
      where: { organization: this.organizationScope(user, false) },
      include: { organization: { select: { name: true, code: true } } }, orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    });
  }

  @Post('demands')
  createDemand(@CurrentUser() user: AuthUser, @Body(new ZodPipe(demand)) dto: z.infer<typeof demand>) {
    const where = this.organizationScope(user, true, true);
    return this.db.$transaction(async (tx) => {
      const org = await tx.outreachOrganization.findFirst({ where: { AND: [where, { id: dto.organizationId }] }, include: { province: true } });
      if (!org) throw new NotFoundException('Không tìm thấy đơn vị trong phạm vi được cấp');
      const row = await tx.outreachDemand.create({ data: { ...dto, provinceCode: org.province.code, createdById: user.id } });
      await this.audit.log({ actorId: user.id, action: 'outreach.demand.create', entityType: 'OutreachDemand', entityId: row.id }, tx);
      return row;
    });
  }

  @Post('demands/:id/review')
  reviewDemand(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(review)) dto: z.infer<typeof review>) {
    this.assertProgramManager(user);
    return this.db.$transaction(async (tx) => {
      const updated = await tx.outreachDemand.updateMany({ where: { id, status: 'SUBMITTED' }, data: { status: dto.status, reviewNote: dto.note } });
      if (!updated.count) throw new ConflictException('Nhu cầu không còn ở trạng thái chờ duyệt');
      await this.audit.log({ actorId: user.id, action: 'outreach.demand.review', entityType: 'OutreachDemand', entityId: id, meta: dto }, tx);
      return { status: dto.status };
    });
  }

  @Get('programs')
  async listPrograms(@CurrentUser() user: AuthUser) {
    const organization = this.organizationScope(user, false, false, [
      ...rosterPermissions, 'outreach.program.manage', 'outreach.budget.manage', 'outreach.budget.reconcile',
    ]);
    const managedOrganizationIds = user.grants
      .filter((grant) => grant.permission === 'outreach.program.manage' && grant.scopeType === 'ORG' && grant.scopeId)
      .map((grant) => grant.scopeId!);
    const programs = await this.db.outreachProgram.findMany({
      where: {
        demand: { organization },
        ...(this.hasHospital(user, 'outreach.program.manage') ? {} : {
          OR: [{ publishedAt: { not: null } }, ...(managedOrganizationIds.length ? [{ demand: { organizationId: { in: managedOrganizationIds } } }] : [])],
        }),
      },
      include: {
        demand: { select: { budget: true, organization: { select: { id: true, name: true } } } },
        speakers: { orderBy: { fullName: 'asc' } },
        sessions: { include: { speakers: { include: { speaker: true } }, materials: { select: { id: true, title: true, description: true, url: true, storageKey: true } } }, orderBy: { startsAt: 'asc' } },
        materials: { where: { sessionId: null }, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, description: true, url: true, storageKey: true } },
        budgetLines: { orderBy: { category: 'asc' } },
      },
      orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
    });
    return programs.map((row) => {
      const canManageBudget = this.hasHospital(user, 'outreach.budget.manage') ||
        this.hasOrganizationPermission(user, 'outreach.budget.manage', row.demand.organization.id);
      const canReconcileBudget = this.hasHospital(user, 'outreach.budget.reconcile') ||
        this.hasOrganizationPermission(user, 'outreach.budget.reconcile', row.demand.organization.id);
      const canViewBudget = canManageBudget || canReconcileBudget;
      return {
        ...row,
        demand: canViewBudget ? row.demand : { ...row.demand, budget: null },
        sessions: row.sessions.map((session) => ({ ...session, materials: session.materials.map(({ storageKey, ...materialRow }) => ({
          ...materialRow, protectedFile: !!storageKey,
        })) })),
        materials: row.materials.map(({ storageKey, ...materialRow }) => ({ ...materialRow, protectedFile: !!storageKey })),
        budgetLines: canViewBudget ? row.budgetLines : [],
        budgetTotal: canViewBudget ? row.budgetLines.reduce((sum, line) => sum + Number(line.actualAmount ?? line.plannedAmount), 0) : null,
        canManageBudget,
        canReconcileBudget,
      };
    });
  }

  @Post('programs/:id/speakers')
  async addSpeaker(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(speaker)) dto: z.infer<typeof speaker>, @Req() req: Request) {
    const target = await this.participantProgram(user, id, ['outreach.program.manage']);
    if (target.endsAt <= new Date()) throw new ConflictException('Không thể cập nhật chương trình đã kết thúc');
    const row = await this.db.outreachSpeaker.create({ data: { ...dto, programId: id } });
    await this.audit.log({ actorId: user.id, action: 'outreach.speaker.create', entityType: 'OutreachSpeaker', entityId: row.id, meta: { programId: id }, ip: req.ip });
    return row;
  }

  @Post('programs/:id/sessions')
  async addSession(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(outreachSession)) dto: z.infer<typeof outreachSession>, @Req() req: Request) {
    const target = await this.participantProgram(user, id, ['outreach.program.manage']);
    if (target.endsAt <= new Date() || dto.startsAt < target.startsAt || dto.endsAt > target.endsAt) {
      throw new ConflictException('Lịch buổi phải nằm trong thời gian chương trình chưa kết thúc');
    }
    const speakers = await this.db.outreachSpeaker.findMany({ where: { programId: id, id: { in: dto.speakerIds } }, select: { id: true } });
    if (speakers.length !== new Set(dto.speakerIds).size) throw new NotFoundException('Có báo cáo viên không thuộc chương trình này');
    const { speakerIds, ...data } = dto;
    const row = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM OutreachProgram WHERE id = ${id} FOR UPDATE`;
      if (speakerIds.length) {
        const conflict = await tx.outreachSession.findFirst({
          where: {
            programId: id,
            startsAt: { lt: dto.endsAt },
            endsAt: { gt: dto.startsAt },
            speakers: { some: { speakerId: { in: speakerIds } } },
          },
          select: { id: true, title: true },
        });
        if (conflict) throw new ConflictException(`Báo cáo viên đã được xếp ở buổi "${conflict.title}" trong khung giờ này`);
      }
      return tx.outreachSession.create({
        data: { ...data, programId: id, createdById: user.id, speakers: { create: speakerIds.map((speakerId) => ({ speakerId })) } },
        include: { speakers: { include: { speaker: true } } },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    await this.audit.log({ actorId: user.id, action: 'outreach.session.create', entityType: 'OutreachSession', entityId: row.id, meta: { programId: id, speakerIds }, ip: req.ip });
    return row;
  }

  @Post('programs/:id/material-files')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: env.FILE_MAX_BYTES, files: 1 } }))
  async addMaterialFile(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(materialFile)) dto: z.infer<typeof materialFile>, @UploadedFile() file: OutreachUploadedFile | undefined, @Req() req: Request) {
    const targetProgram = await this.participantProgram(user, id, ['outreach.program.manage']);
    if (targetProgram.endsAt <= new Date()) throw new ConflictException('Không thể cập nhật chương trình đã kết thúc');
    if (!file || !file.size || file.size > env.FILE_MAX_BYTES) throw new BadRequestException('Tệp học liệu rỗng hoặc vượt quá dung lượng cho phép');
    if (file.mimetype !== 'application/pdf' || !file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
      throw new BadRequestException('Học liệu tải lên phải là tệp PDF hợp lệ');
    }
    if (dto.sessionId && !await this.db.outreachSession.findFirst({ where: { id: dto.sessionId, programId: id }, select: { id: true } })) {
      throw new NotFoundException('Buổi học không thuộc chương trình này');
    }
    await this.files.scanUploadedFile(file.buffer);
    const storageKey = randomUUID();
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu trữ tệp không hợp lệ');
    await mkdir(root, { recursive: true });
    await writeFile(target, file.buffer, { flag: 'wx', mode: 0o600 });
    try {
      return await this.db.$transaction(async (tx) => {
        const row = await tx.outreachMaterial.create({
          data: {
            programId: id, sessionId: dto.sessionId, title: dto.title, description: dto.description,
            url: null, storageKey, mimeType: file.mimetype, size: file.size,
            sha256: createHash('sha256').update(file.buffer).digest('hex'), createdById: user.id,
          },
          select: { id: true, programId: true, sessionId: true, title: true, description: true, createdAt: true },
        });
        await this.audit.log({ actorId: user.id, action: 'outreach.material.upload', entityType: 'OutreachMaterial', entityId: row.id,
          meta: { programId: id, sessionId: dto.sessionId ?? null, size: file.size }, ip: req.ip }, tx);
        return row;
      });
    } catch (error) {
      try {
        await unlink(target);
      } catch {
        throw new ServiceUnavailableException('Không lưu được học liệu và không thể dọn tệp tạm; cần kiểm tra kho tệp');
      }
      throw error;
    }
  }

  @Get('materials/:materialId/file')
  async downloadMaterial(@CurrentUser() user: AuthUser, @Param('materialId', ParseUUIDPipe) materialId: string,
    @Req() req: Request, @Res() res: Response) {
    const materialRow = await this.db.outreachMaterial.findUnique({ where: { id: materialId } });
    if (!materialRow?.storageKey) throw new NotFoundException('Không tìm thấy tệp học liệu');
    await this.assertMaterialAccess(user, materialRow.programId);
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, materialRow.storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu trữ tệp không hợp lệ');
    let bytes: Buffer;
    try {
      bytes = await readFile(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new ServiceUnavailableException('Tệp học liệu hiện không khả dụng');
      throw error;
    }
    if (materialRow.sha256 && createHash('sha256').update(bytes).digest('hex') !== materialRow.sha256) {
      throw new ServiceUnavailableException('Tệp học liệu không khớp mã kiểm tra; đã chặn tải xuống');
    }
    await this.audit.log({ actorId: user.id, action: 'outreach.material.download', entityType: 'OutreachMaterial', entityId: materialRow.id,
      meta: { programId: materialRow.programId, sha256: materialRow.sha256 }, ip: req.ip });
    res.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(bytes.length), 'Content-Disposition': 'attachment; filename="hoc-lieu.pdf"',
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(bytes);
  }

  @Post('programs/:id/budget-lines')
  async addBudgetLine(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(budgetLine)) dto: z.infer<typeof budgetLine>, @Req() req: Request) {
    const target = await this.participantProgram(user, id, ['outreach.budget.manage']);
    if (target.endsAt <= new Date()) throw new ConflictException('Không thể cập nhật kinh phí chương trình đã kết thúc');
    const row = await this.db.outreachBudgetLine.create({ data: { ...dto, programId: id, enteredById: user.id } });
    await this.audit.log({ actorId: user.id, action: 'outreach.budget_line.create', entityType: 'OutreachBudgetLine', entityId: row.id, meta: { programId: id, category: dto.category }, ip: req.ip });
    return row;
  }

  @Post('programs/:id/budget-lines/:lineId/reconcile')
  async reconcileBudgetLine(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string, @Body(new ZodPipe(budgetReconciliation)) dto: z.infer<typeof budgetReconciliation>, @Req() req: Request) {
    const target = await this.participantProgram(user, id, ['outreach.budget.reconcile']);
    if (target.endsAt > new Date()) throw new ConflictException('Chỉ đối soát kinh phí sau khi chương trình kết thúc');
    return this.db.$transaction(async (tx) => {
      const changed = await tx.outreachBudgetLine.updateMany({
        where: { id: lineId, programId: id },
        data: { actualAmount: dto.actualAmount, referenceNo: dto.referenceNo, reconciledById: user.id, reconciledAt: new Date() },
      });
      if (!changed.count) throw new NotFoundException('Không tìm thấy khoản kinh phí của chương trình');
      await this.audit.log({ actorId: user.id, action: 'outreach.budget_line.reconcile', entityType: 'OutreachBudgetLine', entityId: lineId,
        meta: { programId: id, referenceNo: dto.referenceNo }, ip: req.ip }, tx);
      return tx.outreachBudgetLine.findUniqueOrThrow({ where: { id: lineId } });
    });
  }

  @Post('programs')
  createProgram(@CurrentUser() user: AuthUser, @Body(new ZodPipe(program)) dto: z.infer<typeof program>) {
    this.assertProgramManager(user);
    return this.db.$transaction(async (tx) => {
      const accepted = await tx.outreachDemand.findFirst({ where: { id: dto.demandId, status: 'APPROVED', organization: { active: true, province: { active: true } } } });
      if (!accepted) throw new ConflictException('Chỉ lập chương trình từ nhu cầu đã duyệt của đơn vị đang hoạt động');
      const row = await tx.outreachProgram.create({ data: { ...dto, createdById: user.id } });
      await this.audit.log({ actorId: user.id, action: 'outreach.program.create', entityType: 'OutreachProgram', entityId: row.id }, tx);
      return row;
    });
  }

  @Post('programs/:id/publish')
  publishProgram(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    this.assertProgramManager(user);
    return this.db.$transaction(async (tx) => {
      const publishedAt = new Date();
      const updated = await tx.outreachProgram.updateMany({ where: { id, publishedAt: null, startsAt: { gt: publishedAt }, demand: { organization: { active: true, province: { active: true } } } }, data: { publishedAt } });
      if (!updated.count) throw new ConflictException('Chương trình đã công bố, đã đến giờ bắt đầu hoặc đơn vị không còn hoạt động');
      await this.audit.log({ actorId: user.id, action: 'outreach.program.publish', entityType: 'OutreachProgram', entityId: id }, tx);
      return { publishedAt };
    });
  }

  private assertProgramManager(user: AuthUser) {
    if (!this.hasHospital(user, 'outreach.program.manage')) throw new ForbiddenException('Cần quyền quản lý tập huấn cấp bệnh viện');
  }

  @Get('programs/:id/participants')
  async participants(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.participantProgram(user, id, ['outreach.program.manage', ...rosterPermissions]);
    const rows = await this.db.outreachParticipant.findMany({ where: { programId: id }, orderBy: [{ fullName: 'asc' }, { id: 'asc' }] });
    return rows.map((row) => ({ ...row, verifyToken: row.certificateNo ? this.certificateToken(row.certificateNo) : null }));
  }

  @Post('programs/:id/participants')
  async nominate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(nominee)) dto: z.infer<typeof nominee>) {
    await this.participantProgram(user, id, ['outreach.registration.manage']);
    try {
      return await this.db.$transaction(async (tx) => {
        const row = await tx.outreachProgram.findFirst({
          where: { id, publishedAt: { not: null }, startsAt: { gt: new Date() }, demand: { organization: { active: true, province: { active: true } } } },
          include: { _count: { select: { participants: true } } },
        });
        if (!row) throw new ConflictException('Chương trình chưa công bố hoặc đã hết thời hạn ghi danh');
        if (row._count.participants >= row.capacity) throw new ConflictException('Chương trình đã đủ chỉ tiêu');
        const participant = await tx.outreachParticipant.create({ data: { ...dto, personCode: dto.personCode.toUpperCase(), programId: id } });
        await this.audit.log({ actorId: user.id, action: 'outreach.participant.nominate', entityType: 'OutreachParticipant', entityId: participant.id }, tx);
        return participant;
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
        throw new ConflictException('Mã cán bộ đã có trong danh sách hoặc danh sách vừa thay đổi');
      }
      throw error;
    }
  }

  @Post('programs/:id/participants/:participantId/results')
  async recordResult(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Param('participantId', ParseUUIDPipe) participantId: string, @Body(new ZodPipe(result)) dto: z.infer<typeof result>) {
    const attendance = dto.kind === 'attendance';
    const program = await this.participantProgram(user, id, [attendance ? 'outreach.attendance.manage' : 'outreach.evaluation.manage']);
    if (!program.publishedAt || new Date() < (attendance ? program.startsAt : program.endsAt)) {
      throw new ConflictException(attendance ? 'Chưa đến giờ điểm danh' : 'Chưa kết thúc chương trình tập huấn');
    }
    return this.db.$transaction(async (tx) => {
      const changed = await tx.outreachParticipant.updateMany({
        where: { id: participantId, programId: id, certificateNo: null, version: dto.expectedVersion, ...(attendance ? { result: null } : { attendance: 'PRESENT' }) },
        data: attendance ? { attendance: dto.status, version: { increment: 1 } }
          : { result: dto.status, notes: dto.notes, version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Danh sách đã thay đổi hoặc cán bộ chưa đủ điều kiện ghi kết quả');
      await this.audit.log({ actorId: user.id, action: `outreach.participant.${dto.kind}`, entityType: 'OutreachParticipant', entityId: participantId, meta: { status: dto.status } }, tx);
      return { version: dto.expectedVersion + 1 };
    });
  }

  @Post('programs/:id/participants/:participantId/certificate')
  async issueCertificate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('participantId', ParseUUIDPipe) participantId: string) {
    const program = await this.participantProgram(user, id, ['outreach.certificate.issue']);
    const now = new Date();
    if (!program.publishedAt || program.endsAt > now) throw new ConflictException('Chương trình chưa kết thúc');
    const certificateNo = `CDT-${participantId.toUpperCase()}`;
    return this.db.$transaction(async (tx) => {
      const changed = await tx.outreachParticipant.updateMany({
        where: { id: participantId, programId: id, attendance: 'PRESENT', result: 'PASSED', certificateNo: null },
        data: { certificateNo, certificateIssuedAt: now, version: { increment: 1 } },
      });
      const participant = await tx.outreachParticipant.findFirst({ where: { id: participantId, programId: id } });
      if (!participant?.certificateNo) throw new ConflictException('Chỉ cấp chứng nhận cho người tham dự có kết quả đạt');
      if (changed.count) await this.audit.log({ actorId: user.id, action: 'outreach.certificate.issue',
        entityType: 'OutreachParticipant', entityId: participantId, meta: { certificateNo } }, tx);
      return { certificateNo: participant.certificateNo, verifyToken: this.certificateToken(participant.certificateNo) };
    });
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get('certificates/:number/verify')
  async verifyCertificate(@Param('number') number: string, @Query('token') token: unknown) {
    if (!/^CDT-[0-9A-F-]{36}$/.test(number) || typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return { valid: false };
    const expected = Buffer.from(this.certificateToken(number), 'ascii');
    if (!timingSafeEqual(expected, Buffer.from(token, 'ascii'))) return { valid: false };
    const row = await this.db.outreachParticipant.findUnique({ where: { certificateNo: number },
      select: { fullName: true, certificateIssuedAt: true, program: { select: { title: true } } } });
    return row?.certificateIssuedAt ? { valid: true, serialNo: number, learnerName: row.fullName, programTitle: row.program.title, issuedAt: row.certificateIssuedAt } : { valid: false };
  }

  private certificateToken(number: string) {
    return createHmac('sha256', env.CERT_VERIFY_SECRET ?? env.JWT_SECRET).update(`outreach-certificate:${number}`).digest('base64url');
  }

  private async participantProgram(user: AuthUser, id: string, permissions: string[]) {
    if (user.role === 'ADMIN_TECH' || user.role === 'LEARNER') throw new ForbiddenException('Không có quyền xử lý danh sách tập huấn');
    const grants = user.grants.filter((grant) => permissions.includes(grant.permission));
    const orgIds = grants.flatMap((grant) => grant.scopeType === 'ORG' && grant.scopeId ? [grant.scopeId] : []);
    const hospital = grants.some((grant) => grant.scopeType === 'HOSPITAL');
    if (!hospital && !orgIds.length) throw new ForbiddenException('Không có phạm vi xử lý danh sách tập huấn');
    const program = await this.db.outreachProgram.findFirst({
      where: { id, ...(hospital ? {} : { publishedAt: { not: null }, demand: { organizationId: { in: orgIds } } }) },
    });
    if (!program) throw new NotFoundException('Không tìm thấy chương trình tập huấn');
    return program;
  }

  private async assertMaterialAccess(user: AuthUser, programId: string) {
    if (user.role === 'ADMIN_TECH') throw new ForbiddenException('Không có quyền tải học liệu');
    const program = await this.db.outreachProgram.findUnique({
      where: { id: programId },
      select: { id: true, publishedAt: true, demand: { select: { organizationId: true } } },
    });
    if (!program) throw new NotFoundException('Không tìm thấy chương trình');
    const scoped = this.hasHospital(user, 'outreach.program.manage') ||
      materialPermissions.some((permission) => this.hasHospital(user, permission)) ||
      materialPermissions.some((permission) => this.hasOrganizationPermission(user, permission, program.demand.organizationId));
    const userRecord = await this.db.user.findUnique({ where: { id: user.id }, select: { person: { select: { personCode: true } } } });
    const enrolled = !!userRecord?.person?.personCode && !!await this.db.outreachParticipant.findFirst({
      where: { programId, personCode: userRecord.person.personCode },
      select: { id: true },
    });
    if ((!scoped && !enrolled) || (!program.publishedAt && !this.hasHospital(user, 'outreach.program.manage') &&
      !this.hasOrganizationPermission(user, 'outreach.program.manage', program.demand.organizationId))) {
      throw new ForbiddenException('Tài khoản không thuộc phạm vi được cấp hoặc chưa ghi danh chương trình');
    }
  }

  private hasHospital(user: AuthUser, permission: string) {
    return user.role !== 'ADMIN_TECH' && user.grants.some((g) => g.permission === permission && g.scopeType === 'HOSPITAL');
  }

  private hasOrganizationPermission(user: AuthUser, permission: string, organizationId: string) {
    return user.role !== 'ADMIN_TECH' && user.grants.some((grant) =>
      grant.permission === permission && grant.scopeType === 'ORG' && grant.scopeId === organizationId);
  }

  private assertDirectoryManager(user: AuthUser) {
    if (!this.hasHospital(user, 'outreach.directory.manage')) throw new ForbiddenException('Không có quyền quản lý danh mục chỉ đạo tuyến');
  }

  private organizationScope(user: AuthUser, activeOnly = true, write = false, extraPermissions: string[] = []): Prisma.OutreachOrganizationWhereInput {
    const permission = 'outreach.demand.submit';
    const base = activeOnly ? { active: true, province: { active: true } } : {};
    const permissions = [permission, ...extraPermissions];
    if (permissions.some((code) => this.hasHospital(user, code)) || (!write && (this.hasHospital(user, 'outreach.directory.manage') || this.hasHospital(user, 'outreach.program.manage')))) return base;
    const orgIds = user.role === 'ADMIN_TECH' ? [] : user.grants.flatMap((g) => permissions.includes(g.permission) && g.scopeType === 'ORG' && g.scopeId ? [g.scopeId] : []);
    if (!orgIds.length) throw new ForbiddenException('Không có phạm vi đơn vị chỉ đạo tuyến');
    return { ...base, id: { in: orgIds } };
  }
}
