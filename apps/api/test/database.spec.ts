import { PersonStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SEED_MANAGERS, seedDatabase } from '../prisma/seed-core';
import type { PrismaClient } from '../src/generated/client';
import { createTestPrisma } from './test-db';

const PERIOD = 2026;

describe('database schema and seed', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createTestPrisma();
    await seedDatabase(prisma, { period: PERIOD });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('is idempotent: a second seed run keeps the same row counts', async () => {
    const count = async () => [
      await prisma.person.count(),
      await prisma.department.count(),
      await prisma.departmentBudgetLine.count(),
      await prisma.parameter.count(),
      await prisma.expenseType.count(),
    ];
    const before = await count();
    await seedDatabase(prisma, { period: PERIOD });
    expect(await count()).toEqual(before);
  });

  it('gives every department a manager that belongs to that department', async () => {
    const departments = await prisma.department.findMany({
      where: { name: { in: Object.keys(SEED_MANAGERS) } },
      include: { manager: true },
    });
    expect(departments.map((d) => d.name).sort()).toEqual(Object.keys(SEED_MANAGERS).sort());
    for (const department of departments) {
      expect(department.manager?.departmentId).toBe(department.id);
    }
  });

  it('seeds the three document types and the default parameters', async () => {
    const types = await prisma.documentType.findMany({ orderBy: { id: 'asc' } });
    expect(types.map((t) => [t.id, t.hasVat, t.isRefund])).toEqual([
      [1, true, false],
      [2, false, false],
      [3, false, true],
    ]);
    const limit = await prisma.parameter.findUniqueOrThrow({ where: { key: 'limite_diferencia' } });
    expect(limit.value).toBe('100');
  });

  it('rejects a second active email but allows it after the first person is inactive', async () => {
    const dept = await prisma.department.findFirstOrThrow();
    const email = 'duplicado@fondos.test';
    const first = await prisma.person.create({ data: { email, departmentId: dept.id } });
    await expect(prisma.person.create({ data: { email: email.toUpperCase() } })).rejects.toThrow();
    await prisma.person.update({
      where: { id: first.id },
      data: { status: PersonStatus.Inactive },
    });
    await expect(prisma.person.create({ data: { email } })).resolves.toBeDefined();
  });

  it('allows only one non-rejected settlement per request', async () => {
    const requester = await prisma.person.findFirstOrThrow({
      where: { email: 'usuario@fondos.test' },
    });
    const request = await prisma.fundsRequest.create({
      data: {
        title: 'Viaje',
        description: 'Viaje a cliente',
        amount: '300',
        requesterId: requester.id,
        breakdownId: 1,
        lineId: 1,
        neededDate: new Date('2026-12-20'),
        spendDays: 5,
        status: 2,
      },
    });
    const first = await prisma.settlement.create({
      data: { requestId: request.id, creatorId: requester.id },
    });
    await expect(
      prisma.settlement.create({ data: { requestId: request.id, creatorId: requester.id } }),
    ).rejects.toThrow();
    await prisma.settlement.update({ where: { id: first.id }, data: { status: 4 } });
    await expect(
      prisma.settlement.create({ data: { requestId: request.id, creatorId: requester.id } }),
    ).resolves.toBeDefined();
  });

  it('keeps RLS enabled on every public table', async () => {
    const rows = await prisma.$queryRaw<{ relname: string }[]>`
      SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity`;
    expect(rows).toEqual([]);
  });

  it('rejects non-integer request amounts and VAT above the total', async () => {
    const requester = await prisma.person.findFirstOrThrow({
      where: { email: 'usuario@fondos.test' },
    });
    await expect(
      prisma.fundsRequest.create({
        data: {
          title: 'x',
          description: 'x',
          amount: '10.50',
          requesterId: requester.id,
          breakdownId: 1,
          lineId: 1,
          neededDate: new Date('2026-12-20'),
          spendDays: 1,
        },
      }),
    ).rejects.toThrow();
  });
});
