import type { PrismaService } from '../database/prisma.service.js';
import { EntitiesService } from './entities.service.js';

function buildService() {
  const prisma = {
    competition: { count: vi.fn().mockResolvedValue(0), findMany: vi.fn().mockResolvedValue([]) },
    season: { count: vi.fn().mockResolvedValue(0), findMany: vi.fn().mockResolvedValue([]) },
    fixture: { count: vi.fn().mockResolvedValue(0), findMany: vi.fn().mockResolvedValue([]) },
    analysisJob: { findMany: vi.fn().mockResolvedValue([]) },
    prediction: { findMany: vi.fn().mockResolvedValue([]) },
  };
  const service = new EntitiesService(prisma as unknown as PrismaService);
  return { service, prisma };
}

describe('EntitiesService filters', () => {
  it('filters competitions by country and type using normalized type', async () => {
    const { service, prisma } = buildService();
    await service.listCompetitions({ page: 1, pageSize: 25, country: 'Colombia', type: 'league' });
    expect(prisma.competition.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { country: 'Colombia', type: 'LEAGUE' },
      }),
    );
  });

  it('filters seasons by multiple competitions or country/type', async () => {
    const { service, prisma } = buildService();
    await service.listSeasons({
      page: 1,
      pageSize: 100,
      competitionIds: 'comp-a, comp-b',
      country: 'Brasil',
      type: 'cup',
    });
    expect(prisma.season.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          competitionId: { in: ['comp-a', 'comp-b'] },
          competition: { country: 'Brasil', type: 'CUP' },
        },
      }),
    );
  });

  it('filters fixtures by multiple competition ids, country and type', async () => {
    const { service, prisma } = buildService();
    await service.listFixtures({
      page: 1,
      pageSize: 25,
      competitionIds: 'comp-a,comp-b',
      country: 'Inglaterra',
      type: 'league',
      seasonId: 'season-1',
      status: 'finished',
    });
    expect(prisma.fixture.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          competition: {
            id: { in: ['comp-a', 'comp-b'] },
            country: 'Inglaterra',
            type: 'LEAGUE',
          },
          seasonId: 'season-1',
          status: 'FINISHED',
        }),
      }),
    );
  });

  it('keeps competitionId working as a single-competition filter', async () => {
    const { service, prisma } = buildService();
    await service.listFixtures({ page: 1, pageSize: 25, competitionId: 'legacy-id' });
    expect(prisma.fixture.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          competition: { id: { in: ['legacy-id'] } },
        }),
      }),
    );
  });
});
