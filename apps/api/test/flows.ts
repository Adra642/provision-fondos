import { expect } from 'vitest';
import type { PrismaClient } from '../src/generated/client';
import { People, type TestApp } from './test-app';

/** Body of a funds request that passes every rule. */
export const requestInput = (overrides: Record<string, unknown> = {}) => ({
  title: 'Viaje a cliente',
  description: 'Visita comercial',
  amount: '300',
  breakdownId: 1,
  lineId: 1,
  neededDate: '2026-12-20',
  spendDays: 5,
  ...overrides,
});

/** Body of a transport invoice dated inside the spend window. */
export const lineInput = (overrides: Record<string, unknown> = {}) => ({
  documentTypeId: 1,
  documentNumber: 'F-001',
  documentDate: '2026-12-08',
  totalAmount: '121.00',
  vatAmount: '0',
  expenseTypeId: 1,
  ...overrides,
});

/** Takes a new request through delivery; every step must succeed. */
export async function deliver(t: TestApp, overrides: Record<string, unknown> = {}) {
  const created = await t.as(People.user).post('/requests', requestInput(overrides));
  expect(created.status).toBe(201);
  const requestId = created.body.id as number;
  for (const [who, action] of [
    [People.manager, 'approve'],
    [People.control, 'authorize'],
    [People.treasury, 'deliver'],
  ] as const) {
    const response = await t.as(who).post(`/requests/${requestId}/${action}`);
    expect(response.status, action).toBe(200);
    if (action === 'deliver') {
      return { requestId, settlementId: response.body.settlementId as number };
    }
  }
  throw new Error('The request was not delivered');
}

/** Delivers a request, adds the documents and submits, approves and sends its settlement. */
export async function sentToControl(
  t: TestApp,
  lines: Record<string, unknown>[],
  overrides: Record<string, unknown> = {},
): Promise<number> {
  const { settlementId } = await deliver(t, overrides);
  const base = `/settlements/${settlementId}`;
  for (const document of lines) {
    const added = await t.as(People.user).post(`${base}/lines`, lineInput(document));
    expect(added.status, 'add document').toBe(201);
  }
  for (const [who, action] of [
    [People.user, 'submit'],
    [People.manager, 'approve'],
    [People.manager, 'send'],
  ] as const) {
    expect((await t.as(who).post(`${base}/${action}`)).status, action).toBe(200);
  }
  return settlementId;
}

/** Changes a parameter and returns how to put back the value it had. */
export async function setParameter(prisma: PrismaClient, key: string, value: string) {
  const before = await prisma.parameter.findUniqueOrThrow({ where: { key } });
  await prisma.parameter.update({ where: { key }, data: { value } });
  return () => prisma.parameter.update({ where: { key }, data: { value: before.value } });
}

/**
 * The database is shared by every spec file: remembers the budgets and returns how to put
 * them back, removing the ones created since.
 */
export async function snapshotBudget(prisma: PrismaClient) {
  const budgets = await prisma.departmentBudget.findMany();
  const lines = await prisma.departmentBudgetLine.findMany();
  const budgetKey = (b: (typeof budgets)[number] | (typeof lines)[number]) => ({
    period: b.period,
    departmentId: b.departmentId,
    breakdownId: b.breakdownId,
  });
  const lineKey = (l: (typeof lines)[number]) => ({ ...budgetKey(l), lineId: l.lineId });
  const id = (key: object) => Object.values(key).join('/');

  return async () => {
    const knownLines = new Set(lines.map((l) => id(lineKey(l))));
    for (const line of await prisma.departmentBudgetLine.findMany()) {
      if (knownLines.has(id(lineKey(line)))) continue;
      const where = { period_departmentId_breakdownId_lineId: lineKey(line) };
      await prisma.departmentBudgetLine.delete({ where });
    }
    const knownBudgets = new Set(budgets.map((b) => id(budgetKey(b))));
    for (const budget of await prisma.departmentBudget.findMany()) {
      if (knownBudgets.has(id(budgetKey(budget)))) continue;
      const where = { period_departmentId_breakdownId: budgetKey(budget) };
      await prisma.departmentBudget.delete({ where });
    }
    for (const budget of budgets) {
      const where = { period_departmentId_breakdownId: budgetKey(budget) };
      await prisma.departmentBudget.update({ where, data: { status: budget.status } });
    }
    for (const line of lines) {
      const { allocated, extension, used } = line;
      const where = { period_departmentId_breakdownId_lineId: lineKey(line) };
      await prisma.departmentBudgetLine.update({ where, data: { allocated, extension, used } });
    }
  };
}
