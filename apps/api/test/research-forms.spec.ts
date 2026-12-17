import { randomUUID } from 'node:crypto';
import { AuthUser } from '../src/common/auth.types';
import { TemplatesController } from '../src/modules/projects/templates.controller';

jest.mock('../src/config/env', () => ({ env: { FILE_MAX_BYTES: 20000000 } }));

const id = randomUUID();
const actor = (role: AuthUser['role']): AuthUser => ({ id: randomUUID(), orgUnitId: null, grants: [], role });
const pi = actor('STAFF');
const member = actor('STAFF');
const manager = actor('OFFICER_NCKH');
manager.grants.push({ permission: 'research.council.manage', scopeType: 'HOSPITAL', scopeId: null });

function fixture(status = 'DRAFT', state = 'PUBLISHED') {
  const project = { id, status, orgUnitId: randomUUID(), members: [{ userId: pi.id, role: 'PI' }] };
  const session = { state, project, projectId: id, kind: 'ACCEPTANCE',
    members: [{ reviewerId: member.id, duty: 'REVIEWER', acknowledgedAt: new Date() }] };
  const db = {
    researchProject: { findUniqueOrThrow: async () => project },
    councilSession: { findUniqueOrThrow: async () => session },
    researchTemplate: { findMany: async () => [] },
    formRevision: { findMany: jest.fn().mockResolvedValue([]) },
    user: { findMany: async () => [] },
  };
  const controller = new TemplatesController({ get: async () => project } as never, db as never, {} as never, {} as never);
  return { controller, db };
}

describe('Research forms permissions', () => {
  it.each([['DRAFT', [5]], ['SUBMITTED', [5]], ['LIST_APPROVED', [6]], ['IN_PROGRESS', [9, 10]], ['ACCEPTED', []]] as const)(
    '%s filters forms by stage and PI', async (status, slots) => {
      const { controller } = fixture(status);
      const rows = await controller.list(pi, 'project', id);
      expect(rows.map(row => row.slot)).toEqual(slots);
      expect(rows.every(row => row.submit === (status !== 'SUBMITTED'))).toBe(true);
      expect(await controller.list(member, 'project', id)).toEqual([]);
    });
  it('hides PL01–04 and rejects direct out-of-scope downloads', async () => {
    const { controller } = fixture();
    expect((await controller.list(actor('ADMIN_TECH'), 'admin')).map(r => r.slot)).toEqual([0,5,6,7,8,9,10,11,12]);
    await expect(controller.download(pi, 11, 'project', id, {} as never)).rejects.toMatchObject({ status: 403 });
    await expect(controller.list(actor('LEARNER'), 'new')).rejects.toMatchObject({ status: 403 });
  });
  it('isolates ballots until close and excludes project members', async () => {
    const { controller, db } = fixture();
    expect((await controller.list(member, 'council', id)).map(r => r.slot)).toEqual([11]);
    expect((await controller.list(manager, 'council', id)).map(r => r.slot)).toEqual([12]);
    expect(db.formRevision.findMany.mock.lastCall[0].where.OR).toEqual([{ slot: 12, ownerId: id }]);
    expect(await controller.list(pi, 'council', id)).toEqual([]);
  });
  it('allows only the actual author to correct a returned closed ballot', async () => {
    const { controller, db } = fixture('IN_PROGRESS', 'CLOSED');
    db.formRevision.findMany.mockResolvedValue([{ slot: 11, ownerId: member.id, authorId: member.id, status: 'CHANGES' }]);
    expect((await controller.list(member, 'council', id))[0].submit).toBe(true);
    expect((await controller.list(manager, 'council', id))[0].submit).toBe(false);
  });
});
