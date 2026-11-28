/**
 * Minimal E2E: boots the app with its DI graph wired up (no network calls) and
 * verifies /api/v1/health/live. Expands with /register + /login + /me when a
 * test Postgres is configured in CI.
 */
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Boot + health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Required env guards from AppConfigService
    process.env.DATABASE_URL ??= 'postgresql://findit:findit@localhost:5432/findit_ai?schema=public';
    process.env.JWT_ACCESS_SECRET ??= 'a'.repeat(40);
    process.env.JWT_REFRESH_SECRET ??= 'b'.repeat(40);
    process.env.AI_SERVICE_INTERNAL_TOKEN ??= 'c'.repeat(32);

    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication({ bufferLogs: true });
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('liveness returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health/live');
    expect(res.status).toBe(200);
  });
});
