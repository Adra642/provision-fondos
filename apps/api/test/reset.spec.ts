import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertResetAllowed, resetDatabase } from '../prisma/reset-core';
import { SEED_PEOPLE, seedDatabase } from '../prisma/seed-core';
import type { PrismaClient } from '../src/generated/client';
import { RESET_DB_NAME } from './db-urls';
import { createTestPrisma } from './test-db';

describe('manual database reset', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createTestPrisma(RESET_DB_NAME);
    await seedDatabase(prisma, { period: 2026 });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('needs --confirm, and --allow-remote for a database elsewhere', () => {
    const local = 'postgresql://u:p@localhost:5432/db';
    const remote = 'postgresql://u:p@db.example.com:5432/db';
    expect(() => assertResetAllowed(local, [])).toThrow('--confirm');
    expect(assertResetAllowed(local, ['--confirm'])).toBe('localhost');
    expect(() => assertResetAllowed(remote, ['--confirm'])).toThrow('--allow-remote');
    expect(assertResetAllowed(remote, ['--confirm', '--allow-remote'])).toBe('db.example.com');
  });

  it('leaves only the seed data', async () => {
    await prisma.person.create({ data: { email: 'extra@fondos.test' } });
    await prisma.department.create({ data: { name: 'TEMPORAL' } });
    await prisma.parameter.update({ where: { key: 'max_dias_gasto' }, data: { value: '5' } });
    await prisma.departmentBudgetLine.updateMany({ data: { used: '10', extension: '10' } });

    await resetDatabase(prisma, { period: 2026 });

    const people = await prisma.person.findMany({ orderBy: { email: 'asc' } });
    expect(people.map((p) => p.email)).toEqual(SEED_PEOPLE.map((p) => p.email).sort());
    expect(await prisma.department.count()).toBe(3);
    expect(await prisma.fundsRequest.count()).toBe(0);
    expect(await prisma.settlement.count()).toBe(0);
    expect(await prisma.accountingEntry.count()).toBe(0);
    const days = await prisma.parameter.findUniqueOrThrow({ where: { key: 'max_dias_gasto' } });
    expect(days.value).toBe('30');
    const changed = await prisma.departmentBudgetLine.count({
      where: { OR: [{ used: { gt: 0 } }, { extension: { gt: 0 } }] },
    });
    expect(changed).toBe(0);
  });
});
