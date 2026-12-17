import { ProjectsService } from '../src/modules/projects/projects.service';
import { ListQuery } from '../src/modules/projects/projects.dto';

describe('research project catalog filters', () => {
  it('passes recognition states and all SRS catalog filters to the scoped query', async () => {
    const prisma = {
      researchProject: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const service = new ProjectsService(prisma as never, {} as never);
    const user = { id: 'officer', role: 'OFFICER_NCKH' as const, orgUnitId: null, grants: [] };
    const query = ListQuery.parse({
      page: '1',
      pageSize: '20',
      status: 'RECOGNIZED',
      year: '2026',
      field: 'Tim mạch',
      pi: 'Nguyễn',
      rating: 'GOOD',
    });

    await service.list(user, query);
    const where = prisma.researchProject.findMany.mock.calls[0][0].where;
    expect(where.AND).toEqual(expect.arrayContaining([
      { status: 'RECOGNIZED' },
      { createdAt: { gte: new Date('2026-01-01T00:00:00.000Z'), lt: new Date('2027-01-01T00:00:00.000Z') } },
      { field: { contains: 'Tim mạch' } },
      { members: { some: { role: 'PI', user: { fullName: { contains: 'Nguyễn' } } } } },
      { rating: 'GOOD' },
    ]));

    expect(ListQuery.parse({ status: 'ARCHIVED' }).status).toBe('ARCHIVED');
  });
});
