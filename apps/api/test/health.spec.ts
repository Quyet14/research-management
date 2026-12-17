import { HealthController } from '../src/modules/health/health.controller';

describe('health readiness response', () => {
  it('does not disclose infrastructure configuration', async () => {
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([{ result: 1 }]) };
    const controller = new HealthController(prisma as never);

    await expect(controller.ready()).resolves.toEqual({ status: 'ok' });
  });
});
