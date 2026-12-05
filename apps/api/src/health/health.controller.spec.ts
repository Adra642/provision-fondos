import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { HealthController } from './health.controller';

async function createApp(prisma: Pick<PrismaService, '$queryRaw'>): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ controllers: [HealthController] })
    .useMocker((token) => (token === PrismaService ? prisma : undefined))
    .compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

describe('GET /health', () => {
  let healthy: INestApplication;
  let broken: INestApplication;

  beforeAll(async () => {
    healthy = await createApp({ $queryRaw: (async () => [{ '?column?': 1 }]) as never });
    broken = await createApp({
      $queryRaw: (async () => {
        throw new Error('connection refused');
      }) as never,
    });
  });

  afterAll(async () => {
    await healthy.close();
    await broken.close();
  });

  it('answers ok when the database responds', async () => {
    const response = await request(healthy.getHttpServer()).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers 503 when the database is unreachable', async () => {
    const response = await request(broken.getHttpServer()).get('/health');
    expect(response.status).toBe(503);
  });
});
