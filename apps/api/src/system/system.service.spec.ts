import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { SystemService } from './system.service.js';

describe('SystemService', () => {
  let service: SystemService;
  const prisma = { ping: vi.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [SystemService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(SystemService);
    prisma.ping.mockReset();
  });

  it('reports ok when the database responds', async () => {
    prisma.ping.mockResolvedValue(true);
    const health = await service.getHealth();
    expect(health.status).toBe('ok');
    expect(health.database).toBe('up');
    expect(health.service).toBe('matchmind-api');
    expect(Number.isNaN(Date.parse(health.timestamp))).toBe(false);
  });

  it('reports degraded when the database fails', async () => {
    prisma.ping.mockResolvedValue(false);
    const health = await service.getHealth();
    expect(health.status).toBe('degraded');
    expect(health.database).toBe('down');
  });
});
