import { SettlementStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deliver, sentToControl, setParameter, snapshotBudget } from './flows';
import { createTestApp, People, type TestApp } from './test-app';

const INVOICE = 1;
const REFUND = 3;
const TRANSPORT = 1;
const LODGING = 2;

interface Doc {
  type?: number;
  total: string;
  expense?: number | null;
}

describe('settlement closing (API)', () => {
  let t: TestApp;
  let departmentId: number;
  let restoreBudget: () => Promise<void>;
  let restoreLimit: () => Promise<unknown>;

  beforeAll(async () => {
    t = await createTestApp();
    restoreLimit = await setParameter(t.prisma, 'limite_diferencia', '100');
    departmentId = (await t.prisma.department.findUniqueOrThrow({ where: { name: 'COMERCIAL' } }))
      .id;
    restoreBudget = await snapshotBudget(t.prisma);
  });

  afterAll(async () => {
    await restoreBudget();
    await restoreLimit();
    await t.close();
  });

  /** Gives a budget line a known balance so every test starts from the same figures. */
  const setLine = (breakdownId: number, lineId: number, allocated: string, used = '0') =>
    t.prisma.departmentBudgetLine.update({
      where: {
        period_departmentId_breakdownId_lineId: { period: 2026, departmentId, breakdownId, lineId },
      },
      data: { allocated, extension: '0', used },
    });
  const usedOf = async (breakdownId: number, lineId: number) =>
    (
      await t.prisma.departmentBudgetLine.findUniqueOrThrow({
        where: {
          period_departmentId_breakdownId_lineId: {
            period: 2026,
            departmentId,
            breakdownId,
            lineId,
          },
        },
      })
    ).used.toFixed(2);

  /** A settlement sent to Control with these documents. */
  const sent = async (docs: Doc[], amount = '300'): Promise<number> => {
    // Submitting also checks the limit: widen it so authorize can be tested out of range.
    const restore = await setParameter(t.prisma, 'limite_diferencia', '100000');
    try {
      const lines = docs.map((doc) => ({
        documentTypeId: doc.type ?? INVOICE,
        totalAmount: doc.total,
        expenseTypeId: doc.type === REFUND ? null : (doc.expense ?? TRANSPORT),
      }));
      return await sentToControl(t, lines, { amount });
    } finally {
      await restore();
    }
  };
  const authorize = (id: number, body: object = {}, who: string = People.control) =>
    t.as(who).post(`/settlements/${id}/authorize`, body);
  const entriesOf = (id: number) =>
    t.prisma.accountingEntry.findMany({ where: { settlementId: id }, orderBy: { id: 'asc' } });
  const adjustmentOf = (id: number) =>
    t.prisma.settlementAdjustment.findUnique({ where: { settlementId: id } });
  const stateOf = (id: number) => t.prisma.settlement.findUniqueOrThrow({ where: { id } });

  describe('difference limit', () => {
    it.each([
      ['-100 deducts from payroll', '200', 'DESCUENTO', '100.00'],
      ['0 balances', '300', null, null],
      ['+100 is reimbursed', '400', 'REEMBOLSO', '100.00'],
    ])('authorizes at the exact limit: %s', async (_name, total, type, amount) => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total }]);
      const response = await authorize(id);
      expect(response.status).toBe(200);
      expect(response.body.status).toBe(SettlementStatus.Authorized);
      const adjustment = await adjustmentOf(id);
      expect(adjustment?.type ?? null).toBe(type);
      expect(adjustment?.amount.toFixed(2) ?? null).toBe(amount);
    });

    it.each([
      ['-100.01', '199.99'],
      ['+100.01', '400.01'],
    ])('refuses %s with 422 and stores nothing', async (_name, total) => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total }]);
      const response = await authorize(id);
      expect(response.status).toBe(422);
      expect(response.body.details).toMatchObject({ limit: '100.00' });
      expect((await stateOf(id)).status).toBe(SettlementStatus.SentToControl);
      expect(await entriesOf(id)).toHaveLength(0);
      expect(await adjustmentOf(id)).toBeNull();
      expect(await usedOf(1, 1)).toBe('0.00');
    });

    it('follows the limit parameter', async () => {
      await setLine(1, 1, '5000');
      const restore = await setParameter(t.prisma, 'limite_diferencia', '10');
      try {
        const over = await sent([{ total: '310.01' }]);
        expect((await authorize(over)).status).toBe(422);
        const exact = await sent([{ total: '310' }]);
        expect((await authorize(exact)).status).toBe(200);
      } finally {
        await restore();
      }
    });

    it('leaves out rejected documents from the closing', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '300' }, { total: '500' }]);
      await t.as(People.control).post(`/settlements/${id}/lines/2/reject`);
      const response = await authorize(id);
      expect(response.status).toBe(200);
      expect(response.body.closing.result).toBe('BALANCED');
      expect(await usedOf(1, 1)).toBe('300.00');
    });
  });

  describe('accounting entries', () => {
    const summary = (rows: { account: string; debit: unknown; credit: unknown }[]) =>
      rows.map((r) => [r.account, String(r.debit), String(r.credit)]);

    it('balances a settlement with expenses and a refund', async () => {
      await setLine(1, 1, '5000');
      await setLine(1, 2, '5000');
      const id = await sent([
        { total: '200', expense: TRANSPORT },
        { total: '50', expense: LODGING },
        { type: REFUND, total: '50' },
      ]);
      const response = await authorize(id);
      expect(response.status).toBe(200);
      expect(summary(await entriesOf(id))).toEqual([
        ['4070', '0', '300'],
        ['6240', '200', '0'],
        ['6290', '50', '0'],
        ['5700', '50', '0'],
      ]);
      expect(await adjustmentOf(id)).toBeNull();
      expect(response.body.entries).toHaveLength(4);
    });
  });

  describe('budget', () => {
    it('charges only expenses to the line, never refunds, and records the assignment', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '250' }, { type: REFUND, total: '50' }]);
      const response = await authorize(id);
      expect(response.status).toBe(200);
      expect(await usedOf(1, 1)).toBe('250.00');
      const [expense, refund] = response.body.lines;
      expect(expense.budget).toMatchObject({ breakdownId: 1, lineId: 1 });
      expect(refund.budget).toBeNull();
      const row = await t.prisma.settlementLine.findUniqueOrThrow({
        where: { settlementId_lineNumber: { settlementId: id, lineNumber: 1 } },
      });
      expect(row).toMatchObject({ period: 2026, departmentId, breakdownId: 1, budgetLineId: 1 });
    });

    it('accepts a balance equal to the charge and refuses one cent less', async () => {
      await setLine(1, 1, '300.00');
      const equal = await sent([{ total: '300' }]);
      expect((await authorize(equal)).status).toBe(200);
      expect(await usedOf(1, 1)).toBe('300.00');

      await setLine(1, 1, '299.99');
      const short = await sent([{ total: '300' }]);
      const refused = await authorize(short);
      expect(refused.status).toBe(422);
      expect(refused.body.details).toMatchObject({ available: '299.99', requested: '300.00' });
      expect((await stateOf(short)).status).toBe(SettlementStatus.SentToControl);
      expect(await entriesOf(short)).toHaveLength(0);
      expect(await usedOf(1, 1)).toBe('0.00');
      const unassigned = await t.prisma.settlementLine.findUniqueOrThrow({
        where: { settlementId_lineNumber: { settlementId: short, lineNumber: 1 } },
      });
      expect(unassigned.budgetLineId).toBeNull();
    });

    it('rolls everything back when a second line has no balance', async () => {
      await setLine(1, 1, '5000');
      await setLine(1, 2, '10');
      const id = await sent([
        { total: '200', expense: TRANSPORT },
        { total: '100', expense: LODGING },
      ]);
      const refused = await authorize(id, {
        assignments: [{ lineNumber: 2, breakdownId: 1, lineId: 2 }],
      });
      expect(refused.status).toBe(422);
      expect(await usedOf(1, 1)).toBe('0.00');
      expect(await usedOf(1, 2)).toBe('0.00');
    });

    it('lets Control assign a different line of the department to a document', async () => {
      await setLine(1, 1, '5000');
      await setLine(1, 2, '5000');
      const id = await sent([
        { total: '150', expense: TRANSPORT },
        { total: '150', expense: LODGING },
      ]);
      const response = await authorize(id, {
        assignments: [{ lineNumber: 2, breakdownId: 1, lineId: 2 }],
      });
      expect(response.status).toBe(200);
      expect(await usedOf(1, 1)).toBe('150.00');
      expect(await usedOf(1, 2)).toBe('150.00');
      expect(response.body.lines[1].budget).toMatchObject({ breakdownId: 1, lineId: 2 });
    });

    it('adds up several documents charged to the same line', async () => {
      await setLine(1, 1, '250');
      const id = await sent([{ total: '150' }, { total: '150' }]);
      expect((await authorize(id)).status).toBe(422);
      await setLine(1, 1, '300');
      expect((await authorize(id)).status).toBe(200);
      expect(await usedOf(1, 1)).toBe('300.00');
    });

    it('refuses invalid assignments with 422', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '250' }, { type: REFUND, total: '50' }]);
      const post = (assignments: object[]) => authorize(id, { assignments });
      expect((await post([{ lineNumber: 1, breakdownId: 9, lineId: 9 }])).status).toBe(422);
      expect((await post([{ lineNumber: 2, breakdownId: 1, lineId: 1 }])).status).toBe(422);
      expect((await post([{ lineNumber: 7, breakdownId: 1, lineId: 1 }])).status).toBe(422);
      const twice = [
        { lineNumber: 1, breakdownId: 1, lineId: 1 },
        { lineNumber: 1, breakdownId: 1, lineId: 2 },
      ];
      expect((await post(twice)).status).toBe(422);
      expect((await authorize(id, { assignments: [{ lineNumber: 0 }] })).status).toBe(400);
      expect((await stateOf(id)).status).toBe(SettlementStatus.SentToControl);
    });

    it('refuses a closed budget', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '300' }]);
      const where = {
        period_departmentId_breakdownId: { period: 2026, departmentId, breakdownId: 1 },
      };
      await t.prisma.departmentBudget.update({ where, data: { status: 1 } });
      try {
        expect((await authorize(id)).status).toBe(422);
      } finally {
        await t.prisma.departmentBudget.update({ where, data: { status: 0 } });
      }
      expect((await authorize(id)).status).toBe(200);
    });
  });

  describe('concurrency', () => {
    it('lets only one of two simultaneous authorizations use the last balance', async () => {
      await setLine(1, 1, '500');
      const first = await sent([{ total: '300' }]);
      const second = await sent([{ total: '300' }]);
      const results = await Promise.all([authorize(first), authorize(second)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 422]);
      expect(await usedOf(1, 1)).toBe('300.00');
    });

    it('lets both pass when the balance covers them', async () => {
      await setLine(1, 1, '600');
      const first = await sent([{ total: '300' }]);
      const second = await sent([{ total: '300' }]);
      const results = await Promise.all([authorize(first), authorize(second)]);
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      expect(await usedOf(1, 1)).toBe('600.00');
    });

    it('applies a double click only once', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '300' }]);
      const results = await Promise.all([authorize(id), authorize(id)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await usedOf(1, 1)).toBe('300.00');
      expect(await entriesOf(id)).toHaveLength(2);
    });
  });

  describe('permissions and states', () => {
    it('lets only Control authorize', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '300' }]);
      for (const who of [People.user, People.manager, People.treasury, People.admin]) {
        expect((await authorize(id, {}, who)).status).toBe(403);
      }
      expect((await stateOf(id)).status).toBe(SettlementStatus.SentToControl);
    });

    it('answers 404 or 409 when the status does not allow it', async () => {
      await setLine(1, 1, '5000');
      const open = (await deliver(t)).settlementId;
      expect((await authorize(open)).status).toBe(404);
      const approved = await sent([{ total: '300' }]);
      await authorize(approved);
      expect((await authorize(approved)).status).toBe(409);
      expect(
        (await t.as(People.control).post(`/settlements/${approved}/observe`, { text: 'x' })).status,
      ).toBe(409);
    });

    it('records the authorizer, the date and the history', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '300' }]);
      const response = await authorize(id);
      const row = await stateOf(id);
      expect(row.authorizerId).not.toBeNull();
      expect(row.authorizedAt).not.toBeNull();
      expect(response.body.history.map((h: { toStatus: number }) => h.toStatus)).toEqual([
        0, 5, 1, 6, 2,
      ]);
      expect(response.body.allowedActions).toEqual([]);
    });
  });

  describe('detail for the closing screen', () => {
    it('shows Control the closing preview and the lines it can assign, and others neither', async () => {
      await setLine(1, 1, '5000');
      const id = await sent([{ total: '350' }]);
      const control = await t.as(People.control).get(`/settlements/${id}`);
      expect(control.body.closing).toEqual({
        result: 'REIMBURSEMENT',
        amount: '50.00',
        limit: '100.00',
      });
      expect(control.body.allowedActions).toContain('authorize');
      expect(control.body.assignmentLines.length).toBeGreaterThan(0);
      expect(control.body.assignmentLines[0]).toHaveProperty('available');
      const user = await t.as(People.user).get(`/settlements/${id}`);
      expect(user.body.assignmentLines).toEqual([]);
      expect(user.body.entries).toEqual([]);
    });

    it('reports a difference outside the limit and shows entries after authorizing', async () => {
      await setLine(1, 1, '5000');
      const out = await sent([{ total: '500' }]);
      const preview = await t.as(People.control).get(`/settlements/${out}`);
      expect(preview.body.closing).toMatchObject({ result: 'OUT_OF_LIMIT', amount: '200.00' });
      const ok = await sent([{ total: '300' }]);
      await authorize(ok);
      const done = await t.as(People.user).get(`/settlements/${ok}`);
      expect(done.body.entries).toHaveLength(2);
      expect(done.body.closing.result).toBe('BALANCED');
    });
  });
});
