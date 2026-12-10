import { randomUUID } from 'node:crypto';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PersonStatus, Role } from '@provision/shared';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed-core';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { TokenVerifier } from '../src/auth/auth.types';
import { Roles } from '../src/auth/decorators';
import { SupabaseTokenVerifier } from '../src/auth/supabase-token.verifier';
import type { PrismaClient } from '../src/generated/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestPrisma } from './test-db';

const SUPABASE_URL = 'https://test-project.supabase.co';
const ISSUER = `${SUPABASE_URL}/auth/v1`;

@Controller('probe')
class ProbeController {
  @Get('general')
  @Roles(Role.General)
  general(): { ok: true } {
    return { ok: true };
  }

  @Get('control')
  @Roles(Role.Control)
  control(): { ok: true } {
    return { ok: true };
  }

  @Get('undeclared')
  undeclared(): { ok: true } {
    return { ok: true };
  }
}

describe('authentication and roles (API)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let sign: (claims: {
    sub: string;
    email?: string;
    issuer?: string;
    expiresIn?: string;
    extra?: object;
  }) => Promise<string>;

  beforeAll(async () => {
    prisma = createTestPrisma();
    await seedDatabase(prisma, { period: 2026 });
    await prisma.person.updateMany({ data: { authUserId: null } });
    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const jwk = { ...(await exportJWK(publicKey)), alg: 'ES256', kid: 'test-key' };
    const verifier = new SupabaseTokenVerifier(SUPABASE_URL, createLocalJWKSet({ keys: [jwk] }));
    sign = async ({ sub, email, issuer = ISSUER, expiresIn = '5m', extra = {} }) =>
      new SignJWT({ ...(email ? { email } : {}), ...extra })
        .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
        .setSubject(sub)
        .setIssuer(issuer)
        .setAudience('authenticated')
        .setIssuedAt()
        .setExpirationTime(expiresIn)
        .sign(privateKey);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(TokenVerifier)
      .useValue(verifier)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const get = (path: string, token?: string) => {
    const call = request(app.getHttpServer()).get(path);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const subs = new Map<string, string>();
  const subFor = (email: string): string => {
    const known = subs.get(email) ?? randomUUID();
    subs.set(email, known);
    return known;
  };

  const meFor = async (email: string) => {
    const token = await sign({ sub: subFor(email), email });
    const response = await get('/me', token);
    expect(response.status).toBe(200);
    return response.body as {
      roles: Role[];
      department: { name: string } | null;
      active: boolean;
      hasSettlements: boolean;
    };
  };

  it('serves /health without a token', async () => {
    expect((await get('/health')).status).toBe(200);
  });

  it('hides settlements from Treasury only while nobody else is in the department', async () => {
    expect((await meFor('tesoreria@fondos.test')).hasSettlements).toBe(false);
    expect((await meFor('comercial@fondos.test')).hasSettlements).toBe(true);

    const treasury = await prisma.department.findUniqueOrThrow({ where: { name: 'TESORERIA' } });
    const member = await prisma.person.create({
      data: { email: 'cajero@fondos.test', departmentId: treasury.id },
    });
    expect((await meFor('tesoreria@fondos.test')).hasSettlements).toBe(true);
    await prisma.person.delete({ where: { id: member.id } });
  });

  it('rejects a missing token with 401 and the uniform error body', async () => {
    const response = await get('/me');
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ statusCode: 401, error: 'UNAUTHORIZED' });
  });

  it('rejects a malformed token, a wrong issuer and an expired token with 401', async () => {
    expect((await get('/me', 'not-a-jwt')).status).toBe(401);
    const wrongIssuer = await sign({
      sub: randomUUID(),
      email: 'x@x.test',
      issuer: 'https://evil.example/auth/v1',
    });
    expect((await get('/me', wrongIssuer)).status).toBe(401);
    const expired = await sign({ sub: randomUUID(), email: 'x@x.test', expiresIn: '-1m' });
    expect((await get('/me', expired)).status).toBe(401);
  });

  it('rejects a token signed by an unknown key', async () => {
    const other = await generateKeyPair('ES256');
    const forged = await new SignJWT({ email: 'admin@fondos.test' })
      .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
      .setSubject(randomUUID())
      .setIssuer(ISSUER)
      .setAudience('authenticated')
      .setExpirationTime('5m')
      .sign(other.privateKey);
    expect((await get('/me', forged)).status).toBe(401);
  });

  it('derives the roles of each seeded profile from the database', async () => {
    expect((await meFor('usuario@fondos.test')).roles).toEqual([Role.General]);
    expect((await meFor('comercial@fondos.test')).roles).toEqual([Role.AreaManager]);
    expect((await meFor('control@fondos.test')).roles).toEqual([Role.AreaManager, Role.Control]);
    expect((await meFor('tesoreria@fondos.test')).roles).toEqual([Role.AreaManager, Role.Treasury]);
    expect((await meFor('admin@fondos.test')).roles).toEqual([Role.Admin]);
  });

  it('ignores role claims inside the token', async () => {
    const token = await sign({
      sub: subFor('usuario@fondos.test'),
      email: 'usuario@fondos.test',
      extra: { role: 'admin', app_metadata: { roles: ['ADMIN'] } },
    });
    const response = await get('/me', token);
    expect(response.body.roles).toEqual([Role.General]);
  });

  it('rejects with 409 a second Auth user that claims an email already linked', async () => {
    await meFor('comercial@fondos.test');
    const intruder = await sign({ sub: randomUUID(), email: 'comercial@fondos.test' });
    expect((await get('/me', intruder)).status).toBe(409);
  });

  it('keeps the link after the first access', async () => {
    const dept = await prisma.department.findFirstOrThrow({ where: { name: 'COMERCIAL' } });
    await prisma.person.create({ data: { email: 'enlace@fondos.test', departmentId: dept.id } });
    const sub = randomUUID();
    const token = await sign({ sub, email: 'enlace@fondos.test' });
    const first = await get('/me', token);
    const second = await get('/me', await sign({ sub }));
    expect(second.body.id).toBe(first.body.id);
  });

  it('creates a Pending person for an unknown email and blocks business routes with 403', async () => {
    const token = await sign({ sub: randomUUID(), email: 'nuevo@fondos.test' });
    const me = await get('/me', token);
    expect(me.body).toMatchObject({ roles: [Role.Pending], department: null });
    expect((await get('/probe/general', token)).status).toBe(403);
  });

  it('answers 403 when the role is wrong and 200 when it matches', async () => {
    const general = await sign({
      sub: subFor('usuario@fondos.test'),
      email: 'usuario@fondos.test',
    });
    expect((await get('/probe/general', general)).status).toBe(200);
    expect((await get('/probe/control', general)).status).toBe(403);
    const control = await sign({
      sub: subFor('control@fondos.test'),
      email: 'control@fondos.test',
    });
    expect((await get('/probe/control', control)).status).toBe(200);
  });

  it('is fail-closed: a route that declares nothing answers 403', async () => {
    const token = await sign({ sub: subFor('admin@fondos.test'), email: 'admin@fondos.test' });
    expect((await get('/probe/undeclared', token)).status).toBe(403);
  });

  it('gives an inactive person no roles and no access to business routes', async () => {
    const email = 'baja@fondos.test';
    const dept = await prisma.department.findFirstOrThrow({ where: { name: 'COMERCIAL' } });
    await prisma.person.create({
      data: {
        email,
        departmentId: dept.id,
        status: PersonStatus.Inactive,
        authUserId: randomUUID(),
      },
    });
    const person = await prisma.person.findFirstOrThrow({ where: { email } });
    const token = await sign({ sub: person.authUserId ?? '', email });
    const me = await get('/me', token);
    expect(me.body).toMatchObject({ active: false, roles: [] });
    expect((await get('/probe/general', token)).status).toBe(403);
  });
});
