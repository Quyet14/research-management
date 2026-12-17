import { ReportsController } from '../src/modules/reports/reports.controller';

const orgA = '46b6e2dd-cd1f-4875-8192-13f3a43fd789';
const orgB = '80f40f35-5b58-4c87-8182-29a6968de9a9';
const programs = [
  { id: 'program-a1', title: 'Tập huấn A1', startsAt: new Date('2026-03-01T00:00:00.000Z'), demand: { organizationId: orgA, organization: { name: 'Đơn vị A' } } },
  { id: 'program-a2', title: 'Tập huấn A2', startsAt: new Date('2026-04-01T00:00:00.000Z'), demand: { organizationId: orgA, organization: { name: 'Đơn vị A' } } },
  { id: 'program-b1', title: 'Tập huấn B1', startsAt: new Date('2026-05-01T00:00:00.000Z'), demand: { organizationId: orgB, organization: { name: 'Đơn vị B' } } },
];
const participants = [
  { id: 'row-1', programId: 'program-a1', personCode: 'NV-01', attendance: 'PRESENT', result: 'PASSED', certificateIssuedAt: new Date('2026-03-05T00:00:00.000Z') },
  { id: 'row-2', programId: 'program-a1', personCode: 'NV-02', attendance: 'ABSENT', result: 'FAILED', certificateIssuedAt: null },
  { id: 'row-3', programId: 'program-a2', personCode: 'NV-01', attendance: 'PRESENT', result: 'PASSED', certificateIssuedAt: new Date('2026-04-05T00:00:00.000Z') },
  { id: 'row-4', programId: 'program-b1', personCode: 'NV-03', attendance: 'PRESENT', result: 'PASSED', certificateIssuedAt: null },
];

function controllerHarness() {
  const scopedParticipants = (where: { program?: { demand?: { organizationId?: { in?: string[] } } } }) => {
    const orgIds = where.program?.demand?.organizationId?.in;
    const allowedProgramIds = programs.filter((program) => !orgIds || orgIds.includes(program.demand.organizationId)).map((program) => program.id);
    return participants.filter((participant) => allowedProgramIds.includes(participant.programId));
  };
  const db = {
    outreachProgram: {
      findMany: jest.fn(async ({ where }: { where: { demand?: { organizationId?: { in?: string[] } } } }) => {
        const orgIds = where.demand?.organizationId?.in;
        return programs.filter((program) => !orgIds || orgIds.includes(program.demand.organizationId));
      }),
    },
    outreachParticipant: {
      findMany: jest.fn(async ({ where }: { where: Parameters<typeof scopedParticipants>[0] }) => scopedParticipants(where)),
      groupBy: jest.fn(async ({ by, where }: { by: string[]; where: Parameters<typeof scopedParticipants>[0] }) => {
        const selected = scopedParticipants(where);
        if (by.includes('programId')) return selected.map((row) => ({ ...row, _count: { _all: 1 } }));
        const counts = new Map<string, { result: string; attendance: string; _count: { _all: number } }>();
        for (const row of selected) {
          const key = `${row.result}:${row.attendance}`;
          const current = counts.get(key) ?? { result: row.result, attendance: row.attendance, _count: { _all: 0 } };
          current._count._all++;
          counts.set(key, current);
        }
        return [...counts.values()];
      }),
    },
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  return { controller: new ReportsController(db as never, audit as never), db, audit };
}

describe('outreach report summary, per-program detail, CSV, and access scope', () => {
  it('keeps session counts separate from unique people and exports the same per-program rows', async () => {
    const { controller, audit } = controllerHarness();
    const hospitalUser = {
      id: 'reporter', role: 'MANAGER' as const, orgUnitId: null,
      grants: [
        { permission: 'report.view', scopeType: 'HOSPITAL', scopeId: null },
        { permission: 'report.export', scopeType: 'HOSPITAL', scopeId: null },
      ],
    };
    const summary = await (controller as unknown as {
      aggregate: (user: typeof hospitalUser, permission: string, query: { year: number; module: string }) => Promise<{
        total: number; metrics: { records: number; people: number };
      }>;
    }).aggregate(hospitalUser, 'report.view', { year: 2026, module: 'outreach-results' });
    expect(summary.total).toBe(4);
    expect(summary.metrics).toMatchObject({ records: 4, people: 3 });
    const summaryResponse = { set: jest.fn(), send: jest.fn() };
    await controller.exportCsv(hospitalUser, { year: 2026, module: 'outreach-results' }, summaryResponse as never);
    const summaryCsv = summaryResponse.send.mock.calls[0][0] as string;
    expect(summaryCsv).toContain('2026,outreach-results,METRIC_PEOPLE,3');

    const details = await (controller as unknown as {
      programRows: (user: typeof hospitalUser, year: number, permission: string) => Promise<{ id: string; registered: number; uniquePeople: number }[]>;
    }).programRows(hospitalUser, 2026, 'report.view');
    expect(details.map(({ id, registered, uniquePeople }) => ({ id, registered, uniquePeople }))).toEqual([
      { id: 'program-a1', registered: 2, uniquePeople: 2 },
      { id: 'program-a2', registered: 1, uniquePeople: 1 },
      { id: 'program-b1', registered: 1, uniquePeople: 1 },
    ]);

    const response = { set: jest.fn(), send: jest.fn() };
    await controller.outreachProgramsCsv(hospitalUser, { year: 2026 }, response as never);
    const csv = response.send.mock.calls[0][0] as string;
    expect(csv).toContain('"Tập huấn A1","Đơn vị A"');
    expect(csv).toContain('"Tập huấn A1","Đơn vị A",2026-03-01T00:00:00.000Z,2,2,0,1,1,1');
    expect(csv).toContain('"Tập huấn A2","Đơn vị A"');
    expect(csv).toContain('"Tập huấn B1","Đơn vị B"');
    expect(audit.log).toHaveBeenCalled();
  });

  it('returns only the organization covered by a scoped report grant', async () => {
    const { controller } = controllerHarness();
    const scopedUser = {
      id: 'scoped-reporter', role: 'STAFF' as const, orgUnitId: null,
      grants: [{ permission: 'report.view', scopeType: 'ORG', scopeId: orgA }],
    };
    const rows = await (controller as unknown as {
      programRows: (user: typeof scopedUser, year: number, permission: string) => Promise<{ id: string }[]>;
    }).programRows(scopedUser, 2026, 'report.view');
    expect(rows.map((row) => row.id)).toEqual(['program-a1', 'program-a2']);
    const summary = await (controller as unknown as {
      aggregate: (user: typeof scopedUser, permission: string, query: { year: number; module: string }) => Promise<{
        total: number; metrics: { records: number; people: number };
      }>;
    }).aggregate(scopedUser, 'report.view', { year: 2026, module: 'outreach-results' });
    expect(summary.total).toBe(3);
    expect(summary.metrics).toMatchObject({ records: 3, people: 2 });
  });
});
