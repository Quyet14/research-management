import { Controller, ForbiddenException, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuthUser } from '../../common/auth.types';
import { CurrentUser, RequirePermission } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { ZodPipe } from '../../common/zod.pipe';
import { countDistinctPeople } from './distinct-people';

const ReportQuery = z.object({ year: z.coerce.number().int().min(2000).max(9998), module: z.enum(['research', 'inbound', 'outbound', 'outreach', 'outreach-results']) });
type ReportQuery = z.infer<typeof ReportQuery>;
const DetailQuery = ReportQuery.extend({
  module: z.enum(['research', 'inbound', 'outbound']),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});
type DetailQuery = z.infer<typeof DetailQuery>;
type DetailPermission = 'report.view' | 'report.export';

// issuedAt is stored in UTC ISO format on the decision; publication and archival do not change it.
function recognizedProjects(year: { gte: Date; lt: Date }, hospital: boolean, projectIds: string[], unitIds: string[]) {
  const scopes = [];
  if (projectIds.length) scopes.push(Prisma.sql`p.id IN (${Prisma.join(projectIds)})`);
  if (unitIds.length) scopes.push(Prisma.sql`p.orgUnitId IN (${Prisma.join(unitIds)})`);
  const scope = hospital ? Prisma.empty : scopes.length ? Prisma.sql`AND (${Prisma.join(scopes, ' OR ')})` : Prisma.sql`AND FALSE`;
  return Prisma.sql`FROM ResearchProject p JOIN Submission s ON s.ownerId = p.id
    AND s.ownerType = 'RESEARCH_PROJECT' AND s.stageCode = 'RECOGNITION'
    WHERE p.status IN ('RECOGNIZED','ARCHIVED')
    AND NOT EXISTS (SELECT 1 FROM Submission newer WHERE newer.ownerType = s.ownerType AND newer.ownerId = s.ownerId
      AND newer.stageCode = s.stageCode AND newer.versionNo > s.versionNo)
    AND JSON_UNQUOTE(JSON_EXTRACT(s.snapshot,'$.issuedAt')) >= ${year.gte.toISOString()}
    AND JSON_UNQUOTE(JSON_EXTRACT(s.snapshot,'$.issuedAt')) < ${year.lt.toISOString()} ${scope}`;
}

function csvCell(value: string) {
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

@Controller('reports')
export class ReportsController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService) {}

  @Get('details')
  @RequirePermission('report.view')
  details(@CurrentUser() user: AuthUser, @Query(new ZodPipe(DetailQuery)) query: DetailQuery) {
    return this.detailRows(user, query, 'report.view');
  }

  @Get('details.csv')
  @RequirePermission('report.export')
  async exportDetails(@CurrentUser() user: AuthUser, @Query(new ZodPipe(DetailQuery)) query: DetailQuery, @Res() res: Response) {
    const { rows } = await this.detailRows(user, query, 'report.export');
    const research = query.module === 'research';
    const lines = [research ? 'code,title,status,date,count,rating' : 'code,title,status,date,count', ...rows.map((row) => [
      csvCell(row.code ?? ''), csvCell(row.title), csvCell(row.status), row.date.toISOString(), row.count ?? '', ...(research ? [row.rating ?? ''] : []),
    ].join(','))];
    await this.audit.log({ actorId: user.id, action: 'report.export', entityType: 'ReportDetail',
      entityId: `${query.module}:${query.year}:${query.page}`, meta: { page: query.page, count: rows.length } });
    res.set({
      'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="chi-tiet-${query.module}-${query.year}-trang-${query.page}.csv"`,
    });
    res.send('\uFEFF' + lines.join('\r\n'));
  }

  private async detailRows(user: AuthUser, query: DetailQuery, permission: DetailPermission) {
    const grants = user.grants.filter((row) => row.permission === permission);
    const hospital = grants.some((row) => row.scopeType === 'HOSPITAL');
    const ids = (scope: string) => grants.flatMap((row) => row.scopeType === scope && row.scopeId ? [row.scopeId] : []);
    const unitIds = ids('UNIT');
    const projectIds = ids('PROJECT');
    const classIds = ids('CLASS');
    const scoped = unitIds.length || (query.module === 'research' ? projectIds.length : query.module === 'inbound' ? classIds.length : 0);
    if (user.role === 'ADMIN_TECH' || (!hospital && !scoped)) throw new ForbiddenException('Không có phạm vi truy cập chi tiết báo cáo này');
    const year = { gte: new Date(Date.UTC(query.year, 0, 1) - 25_200_000), lt: new Date(Date.UTC(query.year + 1, 0, 1) - 25_200_000) };
    const paging = { skip: (query.page - 1) * 25, take: 26 };
    type Row = { id: string; code: string | null; title: string; status: string; date: Date; rating?: string | null; count: number | null };
    let rows: Row[];
    if (query.module === 'research') {
      const result = await this.db.$queryRaw<Array<Omit<Row,'date'|'count'> & { issued: string }>>`
        SELECT p.id, p.code, p.title, p.rating, p.status, JSON_UNQUOTE(JSON_EXTRACT(s.snapshot,'$.issuedAt')) AS issued
        ${recognizedProjects(year, hospital, projectIds, unitIds)} ORDER BY issued DESC, p.id LIMIT ${paging.take} OFFSET ${paging.skip}`;
      rows = result.map(({ issued, ...row }) => ({ ...row, date: new Date(issued), count: null }));
    } else if (query.module === 'inbound') {
      const result = await this.db.trainingEnrollment.findMany({
        where: { createdAt: year, ...(hospital ? {} : { OR: [{ program: { orgUnitId: { in: unitIds } } }, { classId: { in: classIds } }] }) },
        select: { id: true, status: true, createdAt: true, program: { select: { code: true, title: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], ...paging,
      });
      rows = result.map((row) => ({ id: row.id, ...row.program, status: row.status, date: row.createdAt, count: null }));
    } else {
      const result = await this.db.trainingOutboundPlan.findMany({
        where: { startsAt: year, ...(hospital ? {} : { orgUnitId: { in: unitIds } }) },
        select: { id: true, code: true, title: true, status: true, startsAt: true, _count: { select: { nominees: true } } },
        orderBy: [{ startsAt: 'desc' }, { id: 'asc' }], ...paging,
      });
      rows = result.map(({ startsAt, _count, ...row }) => ({ ...row, date: startsAt, count: _count.nominees }));
    }
    return { rows: rows.slice(0, 25), hasNext: rows.length > 25 };
  }

  @Get('outreach-programs')
  @RequirePermission('report.view')
  outreachPrograms(@CurrentUser() user: AuthUser, @Query(new ZodPipe(ReportQuery.pick({ year: true }))) query: Pick<ReportQuery, 'year'>) {
    return this.programRows(user, query.year, 'report.view');
  }

  @Get('outreach-programs.csv')
  @RequirePermission('report.export')
  async outreachProgramsCsv(@CurrentUser() user: AuthUser, @Query(new ZodPipe(ReportQuery.pick({ year: true }))) query: Pick<ReportQuery, 'year'>, @Res() res: Response) {
    const rows = await this.programRows(user, query.year, 'report.export');
    await this.audit.log({ actorId: user.id, action: 'report.export', entityType: 'OutreachProgramReport',
      entityId: String(query.year), meta: { count: rows.length } });
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="tap-huan-${query.year}.csv"` });
    res.send('\uFEFF' + [
      'program,organization,starts_at,registered,unique_people,unidentified_people,present,passed,certified',
      ...rows.map((row) => [csvCell(row.title), csvCell(row.organization), row.startsAt.toISOString(), row.registered, row.uniquePeople, row.unidentifiedPeople, row.present, row.passed, row.certified].join(',')),
    ].join('\r\n'));
  }

  private async programRows(user: AuthUser, year: number, permission: 'report.view' | 'report.export') {
    const grants = user.grants.filter((row) => row.permission === permission);
    const hospital = grants.some((row) => row.scopeType === 'HOSPITAL');
    const orgIds = grants.flatMap((row) => row.scopeType === 'ORG' && row.scopeId ? [row.scopeId] : []);
    if (user.role === 'ADMIN_TECH' || (!hospital && !orgIds.length)) throw new ForbiddenException('Không có phạm vi báo cáo Chỉ đạo tuyến');
    const startsAt = { gte: new Date(Date.UTC(year, 0, 1) - 25_200_000), lt: new Date(Date.UTC(year + 1, 0, 1) - 25_200_000) };
    const programs = await this.db.outreachProgram.findMany({
      where: { startsAt, publishedAt: { not: null }, ...(hospital ? {} : { demand: { organizationId: { in: orgIds } } }) },
      select: { id: true, title: true, startsAt: true, demand: { select: { organization: { select: { name: true } } } } },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
    if (!programs.length) return [];
    const participantWhere = { program: { startsAt, publishedAt: { not: null }, ...(hospital ? {} : { demand: { organizationId: { in: orgIds } } }) } };
    const [counts, peopleByProgram] = await Promise.all([
      this.db.outreachParticipant.groupBy({
      by: ['programId', 'attendance', 'result', 'certificateIssuedAt'], _count: { _all: true },
      where: participantWhere,
      }),
      this.db.outreachParticipant.findMany({
        where: participantWhere,
        select: { id: true, programId: true, personCode: true },
      }),
    ]);
    const totals = new Map(programs.map((row) => [row.id, { registered: 0, uniquePeople: 0, unidentifiedPeople: 0, present: 0, passed: 0, certified: 0 }]));
    for (const row of counts) {
      const total = totals.get(row.programId);
      if (!total) continue;
      total.registered += row._count._all;
      if (row.attendance === 'PRESENT') total.present += row._count._all;
      if (row.result === 'PASSED') total.passed += row._count._all;
      if (row.certificateIssuedAt) total.certified += row._count._all;
    }
    const identities = new Map<string, { id: string; personCode: string }[]>();
    for (const participant of peopleByProgram) {
      const rows = identities.get(participant.programId) ?? [];
      rows.push({ id: participant.id, personCode: participant.personCode });
      identities.set(participant.programId, rows);
    }
    for (const [programId, rows] of identities) {
      const people = countDistinctPeople(rows);
      const total = totals.get(programId);
      if (total) {
        total.uniquePeople = people.people;
        total.unidentifiedPeople = people.unidentified;
      }
    }
    return programs.map((row) => ({ id: row.id, title: row.title, startsAt: row.startsAt, organization: row.demand.organization.name, ...totals.get(row.id)! }));
  }

  @Get('summary')
  @RequirePermission('report.view')
  summary(@CurrentUser() user: AuthUser, @Query(new ZodPipe(ReportQuery)) query: ReportQuery) {
    return this.aggregate(user, 'report.view', query);
  }

  @Get('summary.csv')
  @RequirePermission('report.export')
  async exportCsv(@CurrentUser() user: AuthUser, @Query(new ZodPipe(ReportQuery)) query: ReportQuery, @Res() res: Response) {
    const report = await this.aggregate(user, 'report.export', query);
    await this.audit.log({ actorId: user.id, action: 'report.export', entityType: 'ReportSummary', entityId: `${query.module}:${query.year}`, meta: { count: report.total } });
    // Every exported cell is a numeric value or an application-defined key, not user-entered text.
    const lines = [
      'year,module,status,count',
      ...report.rows.map((row) => `${query.year},${query.module},${row.status},${row.count}`),
      ...Object.entries(report.metrics).map(([metric, count]) => `${query.year},${query.module},METRIC_${metric.toUpperCase()},${count}`),
    ];
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="bao-cao-${query.module}-${query.year}.csv"` });
    res.send('\uFEFF' + lines.join('\r\n'));
  }

  private async aggregate(user: AuthUser, permission: 'report.view' | 'report.export', query: ReportQuery) {
    const grants = user.grants.filter((grant) => grant.permission === permission);
    const hospital = grants.some((grant) => grant.scopeType === 'HOSPITAL');
    const scopeIds = (type: string) => grants.flatMap((grant) => grant.scopeType === type && grant.scopeId ? [grant.scopeId] : []);
    const unitIds = scopeIds('UNIT');
    const orgIds = scopeIds('ORG');
    const projectIds = scopeIds('PROJECT');
    const classIds = scopeIds('CLASS');
    const hasScope = query.module.startsWith('outreach') ? orgIds.length
      : unitIds.length || (query.module === 'research' ? projectIds.length : query.module === 'inbound' ? classIds.length : 0);
    if (user.role === 'ADMIN_TECH' || (!hospital && !hasScope)) {
      throw new ForbiddenException('Không có phạm vi báo cáo cho phân hệ này');
    }
    const from = new Date(Date.UTC(query.year, 0, 1) - 7 * 3_600_000);
    const until = new Date(Date.UTC(query.year + 1, 0, 1) - 7 * 3_600_000);
    const dateRange = { gte: from, lt: until };
    let rows: { status: string; count: number }[];
    let metrics: Record<string, number> = {};
    if (query.module === 'research') {
      const result = await this.db.$queryRaw<{ status: string; total: bigint }[]>`SELECT p.status, COUNT(*) AS total
        ${recognizedProjects(dateRange, hospital, projectIds, unitIds)} GROUP BY p.status`;
      rows = result.map(row => ({ status: row.status, count: Number(row.total) }));
      metrics = { records: rows.reduce((sum, row) => sum + row.count, 0), uniqueProjects: rows.reduce((sum, row) => sum + row.count, 0) };
    } else if (query.module === 'inbound') {
      const enrollmentWhere = {
        createdAt: dateRange,
        ...(hospital ? {} : { OR: [{ program: { orgUnitId: { in: unitIds } } }, { classId: { in: classIds } }] }),
      };
      const [result, identities] = await Promise.all([
        this.db.trainingEnrollment.groupBy({ by: ['status'], _count: { _all: true }, where: enrollmentWhere }),
        this.db.trainingEnrollment.findMany({ where: enrollmentWhere, select: { id: true, userId: true } }),
      ]);
      rows = result.map((row) => ({ status: row.status, count: row._count._all }));
      metrics = { records: identities.length, ...countDistinctPeople(identities) };
    } else if (query.module === 'outbound') {
      const planWhere = {
        startsAt: dateRange, ...(hospital ? {} : { orgUnitId: { in: unitIds } }),
      };
      const [result, plans] = await Promise.all([
        this.db.trainingOutboundPlan.groupBy({ by: ['status'], _count: { _all: true }, where: planWhere }),
        this.db.trainingOutboundPlan.findMany({
          where: planWhere,
          select: { id: true, nominees: { select: { id: true, employeeCode: true, email: true } } },
        }),
      ]);
      rows = result.map((row) => ({ status: row.status, count: row._count._all }));
      const nominees = plans.flatMap((plan) => plan.nominees);
      metrics = { plans: plans.length, records: nominees.length, ...countDistinctPeople(nominees) };
    } else if (query.module === 'outreach-results') {
      const participantWhere = { program: { startsAt: dateRange, publishedAt: { not: null }, demand: { ...(hospital ? {} : { organizationId: { in: orgIds } }) } } };
      const [result, participants] = await Promise.all([
        this.db.outreachParticipant.groupBy({
        by: ['result', 'attendance'], _count: { _all: true },
        where: participantWhere,
        }),
        this.db.outreachParticipant.findMany({ where: participantWhere, select: { id: true, personCode: true } }),
      ]);
      const counts = new Map<string, number>();
      for (const row of result) {
        const state = row.result ?? (row.attendance === 'PRESENT' ? 'PENDING_EVALUATION' : row.attendance ?? 'PENDING_ATTENDANCE');
        counts.set(state, (counts.get(state) ?? 0) + row._count._all);
      }
      rows = [...counts].map(([status, count]) => ({ status, count }));
      metrics = { records: participants.length, ...countDistinctPeople(participants) };
    } else {
      const demandWhere = { year: query.year, ...(hospital ? {} : { organizationId: { in: orgIds } }) };
      const [count, provinces] = await Promise.all([
        this.db.outreachDemand.count({ where: demandWhere }),
        this.db.outreachDemand.findMany({ where: demandWhere, distinct: ['provinceCode'], select: { provinceCode: true } }),
      ]);
      rows = [{ status: 'DEMAND', count }];
      metrics = { demands: count, provinces: provinces.length };
    }
    rows.sort((a, b) => a.status.localeCompare(b.status));
    return { ...query, rows, metrics, total: rows.reduce((sum, row) => sum + row.count, 0) };
  }
}
