import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('System health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app, { swagger: false });
    await app.init();
  });

  it('GET /api/v1/health returns the health contract', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect((res) => {
        expect([200, 503]).toContain(res.status);
      });

    expect(response.body).toEqual(
      expect.objectContaining({
        service: 'matchmind-api',
        version: '0.1.0',
        database: expect.stringMatching(/^(up|down)$/),
        status: expect.stringMatching(/^(ok|degraded)$/),
      }),
    );
    expect(typeof response.body.timestamp).toBe('string');
  });

  it('returns the normalized error envelope for unknown routes', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/does-not-exist').expect(404);

    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Cannot GET /api/v1/does-not-exist',
        details: [],
        correlationId: expect.any(String),
      },
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
