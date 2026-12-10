import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { seedDatabase } from '../prisma/seed-core';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { TokenVerifier } from '../src/auth/auth.types';
import { SupabaseTokenVerifier } from '../src/auth/supabase-token.verifier';
import { Clock } from '../src/common/time/clock';
import type { PrismaClient } from '../src/generated/client';
import { ReceiptStorage } from '../src/modules/storage/receipt-storage';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestPrisma } from './test-db';

const SUPABASE_URL = 'https://test-project.supabase.co';
/** Fixed "now" of the integration tests: Monday 2026-12-07. */
export const NOW = new Date('2026-12-07T10:00:00.000Z');

/** Seeded people, one per profile. */
export const People = {
  user: 'usuario@fondos.test',
  otherUser: 'usuario2@fondos.test',
  manager: 'comercial@fondos.test',
  control: 'control@fondos.test',
  treasury: 'tesoreria@fondos.test',
  admin: 'admin@fondos.test',
} as const;

/** In-memory receipt store used instead of Supabase Storage. */
export class FakeReceiptStorage extends ReceiptStorage {
  readonly files = new Map<string, { content: Uint8Array; contentType: string }>();

  async upload(path: string, content: Uint8Array, contentType: string): Promise<void> {
    this.files.set(path, { content, contentType });
  }

  async signedUrl(path: string): Promise<string> {
    return `https://storage.test/sign/${path}?token=fake`;
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
  }
}

export interface Caller {
  get(path: string): request.Test;
  post(path: string, body?: object): request.Test;
  put(path: string, body?: object): request.Test;
  patch(path: string, body?: object): request.Test;
  delete(path: string): request.Test;
  /** Uploads one file in the multipart field `file`. */
  upload(path: string, content: Buffer, filename: string): request.Test;
}

export interface Claims {
  sub: string;
  email?: string;
  issuer?: string;
  expiresIn?: string;
  extra?: object;
}

export interface TestApp {
  app: INestApplication;
  prisma: PrismaClient;
  /** Receipts stored during the test run. */
  storage: FakeReceiptStorage;
  /** A token signed with the test key, with the claims the case needs. */
  sign(claims: Claims): Promise<string>;
  /** Authenticated caller for a seeded person. */
  as(email: string): Caller;
  close(): Promise<void>;
}

/**
 * Boots the real AppModule against the integration database with a local signing key and a
 * fixed clock. Seeded people are unlinked first so every test file starts clean.
 */
export async function createTestApp(controllers: unknown[] = []): Promise<TestApp> {
  const prisma = createTestPrisma();
  await seedDatabase(prisma, { period: 2026 });
  await prisma.person.updateMany({ data: { authUserId: null } });
  const storage = new FakeReceiptStorage();
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const jwk = { ...(await exportJWK(publicKey)), alg: 'ES256', kid: 'test-key' };
  const verifier = new SupabaseTokenVerifier(SUPABASE_URL, createLocalJWKSet({ keys: [jwk] }));
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: controllers as never[],
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .overrideProvider(TokenVerifier)
    .useValue(verifier)
    .overrideProvider(ReceiptStorage)
    .useValue(storage)
    .overrideProvider(Clock)
    .useValue({ now: () => NOW })
    .compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const sign = ({
    sub,
    email,
    issuer = `${SUPABASE_URL}/auth/v1`,
    expiresIn = '1h',
    extra = {},
  }: Claims) =>
    new SignJWT({ ...(email ? { email } : {}), ...extra })
      .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
      .setSubject(sub)
      .setIssuer(issuer)
      .setAudience('authenticated')
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(privateKey);

  const tokens = new Map<string, string>();
  for (const email of Object.values(People)) {
    tokens.set(email, await sign({ sub: randomUUID(), email }));
  }

  const as = (email: string): Caller => {
    const token = tokens.get(email);
    if (!token) throw new Error(`No token for ${email}`);
    const call = (method: 'get' | 'post' | 'put' | 'patch', path: string, body?: object) => {
      const test = request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`);
      return body ? test.send(body) : test;
    };
    return {
      get: (path) => call('get', path),
      post: (path, body) => call('post', path, body),
      put: (path, body) => call('put', path, body),
      patch: (path, body) => call('patch', path, body),
      delete: (path) =>
        request(app.getHttpServer()).delete(path).set('Authorization', `Bearer ${token}`),
      upload: (path, content, filename) =>
        request(app.getHttpServer())
          .post(path)
          .set('Authorization', `Bearer ${token}`)
          .attach('file', content, filename),
    };
  };

  return {
    app,
    prisma,
    storage,
    sign,
    as,
    async close() {
      await app.close();
      await prisma.$disconnect();
    },
  };
}
