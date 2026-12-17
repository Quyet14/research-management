import { ConflictException, ForbiddenException } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { env } from '../src/config/env';
import { OutreachController } from '../src/modules/outreach/outreach.controller';

const programId = '1685c3c4-7024-41bf-9387-5f75e776f3f0';
const speakerId = '761a8a33-62ca-4b35-a9e1-fb02e9c2a105';

function controllerHarness(conflict: { id: string; title: string } | null = null) {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: programId }]),
    outreachSession: {
      findFirst: jest.fn().mockResolvedValue(conflict),
      create: jest.fn().mockResolvedValue({ id: 'session-new' }),
    },
  };
  const db = {
    outreachProgram: {
      findFirst: jest.fn().mockResolvedValue({
        id: programId,
        startsAt: new Date(Date.now() - 60_000),
        endsAt: new Date(Date.now() + 3_600_000),
        publishedAt: new Date(),
      }),
    },
    outreachSpeaker: { findMany: jest.fn().mockResolvedValue([{ id: speakerId }]) },
    outreachBudgetLine: { create: jest.fn().mockResolvedValue({ id: 'budget-line' }) },
    $transaction: jest.fn(async (work: (client: typeof tx) => unknown) => work(tx)),
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  const files = { scanUploadedFile: jest.fn() };
  const instance = new OutreachController(db as never, audit as never, files as never);
  return { instance, db, tx, audit };
}

const manager = {
  id: 'user-1',
  role: 'MANAGER' as const,
  orgUnitId: null,
  grants: [{ permission: 'outreach.program.manage', scopeType: 'HOSPITAL', scopeId: null }],
};

describe('outreach scheduling and finance permissions', () => {
  it('does not return demand budgets to program readers without finance permission', async () => {
    const program = {
      id: programId,
      demand: { budget: '9000.00', organization: { id: 'org-1', name: 'Đơn vị thử' } },
      speakers: [],
      sessions: [],
      materials: [],
      budgetLines: [{ plannedAmount: '9000.00', actualAmount: null }],
    };
    const db = { outreachProgram: { findMany: jest.fn().mockResolvedValue([program]) } };
    const instance = new OutreachController(db as never, {} as never, {} as never);
    const reader = {
      id: 'reader',
      role: 'STAFF' as const,
      orgUnitId: null,
      grants: [{ permission: 'outreach.program.manage', scopeType: 'HOSPITAL', scopeId: null }],
    };

    const [result] = await instance.listPrograms(reader);

    expect(result.demand.budget).toBeNull();
    expect(result.budgetLines).toEqual([]);
    expect(result.budgetTotal).toBeNull();
  });

  it('rejects a speaker who already has an overlapping session', async () => {
    const { instance, tx } = controllerHarness({ id: 'session-existing', title: 'Buổi sáng' });
    await expect(instance.addSession(manager, programId, {
      title: 'Buổi mới',
      topic: 'Nội dung kiểm thử lịch',
      startsAt: new Date(Date.now() + 5 * 60_000),
      endsAt: new Date(Date.now() + 35 * 60_000),
      speakerIds: [speakerId],
    }, { ip: '127.0.0.1' } as never)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.$queryRaw).toHaveBeenCalled();
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(tx.outreachSession.findFirst.mock.invocationCallOrder[0]);
    expect(tx.outreachSession.create).not.toHaveBeenCalled();
  });

  it('does not let a program manager create finance lines without the finance grant', async () => {
    const { instance, db } = controllerHarness();
    await expect(instance.addBudgetLine(manager, programId, {
      category: 'Vật tư',
      description: 'Khoản dự toán',
      plannedAmount: '1000.00',
    }, { ip: '127.0.0.1' } as never)).rejects.toBeInstanceOf(ForbiddenException);
    expect(db.outreachBudgetLine.create).not.toHaveBeenCalled();
  });

  it('records the reconciler, timestamp, and accounting reference on reconciliation', async () => {
    const updatedRow = { id: 'budget-line', reconciledById: 'finance-user', referenceNo: 'CT-2026-01' };
    const tx = {
      outreachBudgetLine: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(updatedRow),
      },
    };
    const db = {
      outreachProgram: { findFirst: jest.fn().mockResolvedValue({
        id: programId, startsAt: new Date(Date.now() - 3_600_000), endsAt: new Date(Date.now() - 60_000),
        publishedAt: new Date(Date.now() - 3_600_000),
      }) },
      $transaction: jest.fn(async (work: (client: typeof tx) => unknown) => work(tx)),
    };
    const audit = { log: jest.fn().mockResolvedValue(undefined) };
    const instance = new OutreachController(db as never, audit as never, {} as never);
    const financeUser = {
      id: 'finance-user', role: 'STAFF' as const, orgUnitId: null,
      grants: [{ permission: 'outreach.budget.reconcile', scopeType: 'HOSPITAL', scopeId: null }],
    };
    await expect(instance.reconcileBudgetLine(financeUser, programId, 'b5ae11cc-f551-448f-842c-13e77fbbcc80', {
      actualAmount: '1250.00',
      referenceNo: 'CT-2026-01',
    }, { ip: '127.0.0.1' } as never)).resolves.toEqual(updatedRow);
    expect(tx.outreachBudgetLine.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'b5ae11cc-f551-448f-842c-13e77fbbcc80', programId },
      data: expect.objectContaining({ actualAmount: '1250.00', referenceNo: 'CT-2026-01', reconciledById: 'finance-user' }),
    }));
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({
      actorId: 'finance-user', action: 'outreach.budget_line.reconcile',
    }), tx);
  });

  it('serves a protected material to a listed participant and denies an outside account', async () => {
    const bytes = Buffer.from('%PDF-1.7\nprotected lesson');
    const storageKey = randomUUID();
    const target = resolve(env.FILE_STORAGE_PATH, storageKey);
    await mkdir(resolve(env.FILE_STORAGE_PATH), { recursive: true });
    await writeFile(target, bytes, { flag: 'wx' });
    const db = {
      outreachMaterial: { findUnique: jest.fn().mockResolvedValue({
        id: 'material-1', programId, storageKey, sha256: createHash('sha256').update(bytes).digest('hex'),
      }) },
      outreachProgram: { findUnique: jest.fn().mockResolvedValue({ id: programId, publishedAt: new Date(), demand: { organizationId: 'org-1' } }) },
      user: { findUnique: jest.fn(async ({ where }: { where: { id: string } }) => ({
        person: { personCode: where.id === 'listed-user' ? 'NV-01' : 'NV-OUT' },
      })) },
      outreachParticipant: { findFirst: jest.fn(async ({ where }: { where: { personCode: string } }) =>
        where.personCode === 'NV-01' ? { id: 'participant-1' } : null) },
    };
    const audit = { log: jest.fn().mockResolvedValue(undefined) };
    const instance = new OutreachController(db as never, audit as never, {} as never);
    const response = { set: jest.fn(), end: jest.fn() };
    const request = { ip: '127.0.0.1' };
    try {
      await instance.downloadMaterial({
        id: 'listed-user', role: 'LEARNER', orgUnitId: null, grants: [],
      }, 'material-1', request as never, response as never);
      expect(response.end).toHaveBeenCalledWith(bytes);

      await expect(instance.downloadMaterial({
        id: 'outside-user', role: 'STAFF', orgUnitId: null, grants: [],
      }, 'material-1', request as never, response as never)).rejects.toBeInstanceOf(ForbiddenException);
      expect(response.end).toHaveBeenCalledTimes(1);
    } finally {
      await unlink(target);
    }
  });
});
