import { RequestStatus, SettlementStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { requestInput, sentToControl, setParameter, snapshotBudget } from './flows';
import { createTestApp, People, type TestApp } from './test-app';

describe('reports (API)', () => {
  let t: TestApp;
  let restoreBudget: () => Promise<void>;
  let restoreLimit: () => Promise<unknown>;

  beforeAll(async () => {
    t = await createTestApp();
    // Reimbursements and deductions only exist when the limit allows a difference.
    restoreLimit = await setParameter(t.prisma, 'limite_diferencia', '100');
    restoreBudget = await snapshotBudget(t.prisma);
  });

  afterAll(async () => {
    await restoreBudget();
    await restoreLimit();
    await t.close();
  });

  const get = (who: string, path: string) => t.as(who).get(path);
  const money = (value: string) => Math.round(Number(value) * 100);

  /** A request of the representation line. */
  const representation = (amount = '100') => ({ amount, breakdownId: 2, lineId: 1 });
  const createRequest = async (): Promise<number> => {
    const created = await t.as(People.user).post('/requests', requestInput(representation()));
    expect(created.status).toBe(201);
    return created.body.id as number;
  };
  /** A delivered request with one expense document, sent to Control (not yet authorized). */
  const sent = (total: string): Promise<number> =>
    sentToControl(t, [{ totalAmount: total, expenseTypeId: 4 }], representation('300'));

  describe('scope', () => {
    /** Managers of Control and Treasury also read their own department. */
    const ownDepartment = async (email: string) => {
      const person = await t.prisma.person.findFirstOrThrow({ where: { email } });
      return { requester: { departmentId: person.departmentId } };
    };

    it('counts requests only inside the read scope of each role', async () => {
      await sent('300');
      // One request still in Editing: Control and Treasury must not count it.
      await createRequest();
      const user = await t.prisma.person.findFirstOrThrow({ where: { email: People.user } });
      const manager = await t.prisma.person.findFirstOrThrow({ where: { email: People.manager } });
      const expected = {
        [People.user]: await t.prisma.fundsRequest.count({ where: { requesterId: user.id } }),
        [People.manager]: await t.prisma.fundsRequest.count({
          where: { requester: { departmentId: manager.departmentId } },
        }),
        [People.control]: await t.prisma.fundsRequest.count({
          where: { OR: [{ status: { in: [1, 5, 2] } }, await ownDepartment(People.control)] },
        }),
        [People.treasury]: await t.prisma.fundsRequest.count({
          where: { OR: [{ status: { in: [5, 2] } }, await ownDepartment(People.treasury)] },
        }),
        [People.admin]: await t.prisma.fundsRequest.count(),
      };
      for (const [who, count] of Object.entries(expected)) {
        const response = await get(who, '/reports/requests');
        expect(response.status).toBe(200);
        expect(response.body.total.count, who).toBe(count);
        const byStatus = response.body.byStatus.reduce(
          (sum: number, row: { count: number }) => sum + row.count,
          0,
        );
        expect(byStatus, who).toBe(count);
      }
      expect(expected[People.admin]).toBeGreaterThan(expected[People.treasury]);
    });

    it('counts settlements only inside the read scope of each role', async () => {
      const user = await t.prisma.person.findFirstOrThrow({ where: { email: People.user } });
      const manager = await t.prisma.person.findFirstOrThrow({ where: { email: People.manager } });
      const expected = {
        [People.user]: await t.prisma.settlement.count({
          where: { request: { requesterId: user.id } },
        }),
        [People.manager]: await t.prisma.settlement.count({
          where: {
            request: { requester: { departmentId: manager.departmentId } },
            status: { not: SettlementStatus.Editing },
          },
        }),
        [People.control]: await t.prisma.settlement.count({
          where: {
            OR: [
              { status: { in: [1, 6, 2] } },
              { status: { in: [3, 4] }, observationOrigin: 'CONTROL' },
              {
                request: await ownDepartment(People.control),
                status: { not: SettlementStatus.Editing },
              },
            ],
          },
        }),
        [People.treasury]: 0,
        [People.admin]: await t.prisma.settlement.count(),
      };
      for (const [who, count] of Object.entries(expected)) {
        const response = await get(who, '/reports/settlements');
        expect(response.status).toBe(200);
        expect(response.body.total.count, who).toBe(count);
      }
    });

    it('lets every business role read the dashboard', async () => {
      for (const who of Object.values(People)) {
        // The other two reports are read by every role in the tests above.
        expect((await get(who, '/reports/dashboard')).status, who).toBe(200);
      }
    });
  });

  describe('filters', () => {
    it('rejects malformed dates and inverted ranges with 400', async () => {
      expect((await get(People.admin, '/reports/requests?from=07/12/2026')).status).toBe(400);
      expect(
        (await get(People.admin, '/reports/requests?from=2026-12-10&to=2026-12-01')).status,
      ).toBe(400);
    });

    it('limits requests and settlements to the date range', async () => {
      await sent('300');
      const none = await get(People.admin, '/reports/requests?from=2030-01-01&to=2030-12-31');
      expect(none.body.total).toEqual({ count: 0, amount: '0.00' });
      const noSettlements = await get(People.admin, '/reports/settlements?from=2030-01-01');
      expect(noSettlements.body.total.count).toBe(0);
      const today = await get(People.admin, '/reports/requests?from=2026-12-07&to=2026-12-07');
      const everything = await get(People.admin, '/reports/requests');
      // Every request of the tests is dated on the fixed test day.
      expect(today.body.total).toEqual(everything.body.total);
      // A settlement dated by the database clock, which the test clock does not control.
      const day = 86_400_000;
      const iso = (offset: number) =>
        new Date(Date.now() + offset * day).toISOString().slice(0, 10);
      const settlementsToday = await get(
        People.admin,
        `/reports/settlements?from=${iso(-1)}&to=${iso(1)}`,
      );
      expect(settlementsToday.body.total.count).toBeGreaterThan(0);
    });
  });

  describe('figures', () => {
    it('groups requests by status, department and chosen line with exact amounts', async () => {
      const before = (await get(People.admin, '/reports/requests')).body;
      await sent('300');
      const after = (await get(People.admin, '/reports/requests')).body;
      expect(after.total.count - before.total.count).toBe(1);
      expect(money(after.total.amount) - money(before.total.amount)).toBe(30000);
      const comercial = (report: typeof after) =>
        report.byDepartment.find((d: { name: string }) => d.name === 'COMERCIAL');
      expect(comercial(after).departmentId).toBeTypeOf('number');
      expect(comercial(after).count - (comercial(before)?.count ?? 0)).toBe(1);
      const delivered = (report: typeof after) =>
        report.byStatus.find((s: { status: number }) => s.status === RequestStatus.Delivered)
          ?.count ?? 0;
      expect(delivered(after) - delivered(before)).toBe(1);
      const line = after.byLine.find(
        (l: { breakdownId: number; lineId: number }) => l.breakdownId === 2 && l.lineId === 1,
      );
      expect(line.label).toBe('Gastos de representación · Atenciones a clientes');
    });

    it('moves a settlement from in progress to executed and adds the reimbursement', async () => {
      const before = (await get(People.admin, '/reports/dashboard')).body;
      const id = await sent('350');
      const mid = (await get(People.admin, '/reports/dashboard')).body;
      expect(mid.inProgress.settlements - before.inProgress.settlements).toBe(1);
      expect(mid.inProgress.requests - before.inProgress.requests).toBe(1);
      expect((await t.as(People.control).post(`/settlements/${id}/authorize`, {})).status).toBe(
        200,
      );
      const after = (await get(People.admin, '/reports/dashboard')).body;
      expect(after.executed.settlements - mid.executed.settlements).toBe(1);
      expect(money(after.executed.amount) - money(mid.executed.amount)).toBe(35000);
      expect(after.inProgress.settlements - mid.inProgress.settlements).toBe(-1);
      expect(after.inProgress.requests - mid.inProgress.requests).toBe(-1);
      expect(after.reimbursements.count - mid.reimbursements.count).toBe(1);
      expect(money(after.reimbursements.amount) - money(mid.reimbursements.amount)).toBe(5000);
      expect(after.deductions.count).toBe(mid.deductions.count);
    });

    it('adds the deduction and groups authorized spending by assigned line', async () => {
      const before = (await get(People.admin, '/reports/settlements')).body;
      const id = await sent('250');
      await t.as(People.control).post(`/settlements/${id}/authorize`, {});
      const after = (await get(People.admin, '/reports/settlements')).body;
      expect(after.deductions.count - before.deductions.count).toBe(1);
      expect(money(after.deductions.amount) - money(before.deductions.amount)).toBe(5000);
      const find = (report: typeof after) =>
        report.byLine.find(
          (l: { breakdownId: number; lineId: number }) => l.breakdownId === 2 && l.lineId === 1,
        );
      expect(money(find(after).amount) - money(find(before)?.amount ?? '0')).toBe(25000);
      const authorized = (report: typeof after) =>
        report.byStatus.find((s: { status: number }) => s.status === SettlementStatus.Authorized)
          ?.count ?? 0;
      expect(authorized(after) - authorized(before)).toBe(1);
    });

    it('counts observed, rejected and cancelled by entity', async () => {
      const before = (await get(People.admin, '/reports/dashboard')).body;
      const cancelled = await createRequest();
      await t.as(People.user).post(`/requests/${cancelled}/cancel`);
      const rejected = await createRequest();
      await t.as(People.manager).post(`/requests/${rejected}/reject`);
      const observed = await createRequest();
      await t.as(People.manager).post(`/requests/${observed}/observe`, { text: 'Revisar' });
      const after = (await get(People.admin, '/reports/dashboard')).body;
      expect(after.cancelled.requests - before.cancelled.requests).toBe(1);
      expect(after.rejected.requests - before.rejected.requests).toBe(1);
      expect(after.observed.requests - before.observed.requests).toBe(1);
    });

    it('leaves rejected requests and settlements out of the department and line summaries', async () => {
      type Report = {
        byDepartment: { name: string; count: number; amount: string }[];
        byLine: { breakdownId: number; lineId: number; count: number }[];
      };
      const department = (report: Report) =>
        report.byDepartment.find((d) => d.name === 'COMERCIAL') ?? { count: 0, amount: '0' };
      const line = (report: Report) =>
        report.byLine.find((l) => l.breakdownId === 2 && l.lineId === 1)?.count ?? 0;

      const id = await sent('300');
      const requestsBefore = (await get(People.admin, '/reports/requests')).body;
      const settlementsBefore = (await get(People.admin, '/reports/settlements')).body;
      await t.as(People.manager).post(`/requests/${await createRequest()}/reject`);
      expect((await t.as(People.control).post(`/settlements/${id}/reject`)).status).toBe(200);

      const requests = (await get(People.admin, '/reports/requests')).body;
      expect(department(requests)).toEqual(department(requestsBefore));
      expect(line(requests)).toBe(line(requestsBefore));
      // The rejected settlement leaves; the new empty one opened in its place stays.
      const settlements = (await get(People.admin, '/reports/settlements')).body;
      expect(department(settlements).count).toBe(department(settlementsBefore).count);
      expect(money(department(settlements).amount)).toBe(
        money(department(settlementsBefore).amount) - 30000,
      );
    });

    it('shows a role only its own dashboard figures', async () => {
      const id = await sent('300');
      expect((await t.as(People.control).post(`/settlements/${id}/authorize`, {})).status).toBe(
        200,
      );
      const admin = (await get(People.admin, '/reports/dashboard')).body;
      const treasury = (await get(People.treasury, '/reports/dashboard')).body;
      expect(treasury.executed.settlements).toBe(0);
      expect(treasury.observed.requests).toBe(0);
      expect(admin.executed.settlements).toBeGreaterThan(0);
    });
  });
});
