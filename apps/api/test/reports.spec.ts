import { RequestStatus, SettlementStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, People, type TestApp } from './test-app';

describe('reports (API)', () => {
  let t: TestApp;
  let budgetBefore: Awaited<ReturnType<TestApp['prisma']['departmentBudgetLine']['findMany']>>;

  beforeAll(async () => {
    t = await createTestApp();
    // Reimbursements and deductions only exist when the limit allows a difference.
    await t.prisma.parameter.update({
      where: { key: 'limite_diferencia' },
      data: { value: '100' },
    });
    budgetBefore = await t.prisma.departmentBudgetLine.findMany();
  });

  afterAll(async () => {
    for (const line of budgetBefore) {
      await t.prisma.departmentBudgetLine.update({
        where: {
          period_departmentId_breakdownId_lineId: {
            period: line.period,
            departmentId: line.departmentId,
            breakdownId: line.breakdownId,
            lineId: line.lineId,
          },
        },
        data: { allocated: line.allocated, extension: line.extension, used: line.used },
      });
    }
    await t.prisma.parameter.update({
      where: { key: 'limite_diferencia' },
      data: { value: '0' },
    });
    await t.close();
  });

  const get = (who: string, path: string) => t.as(who).get(path);
  const money = (value: string) => Math.round(Number(value) * 100);

  /** A delivered request with one expense document, sent to Control (not yet authorized). */
  const sentToControl = async (total: string, amount = '300'): Promise<number> => {
    const created = await t.as(People.user).post('/requests', {
      title: 'Viaje',
      description: 'Visita',
      amount,
      breakdownId: 2,
      lineId: 1,
      neededDate: '2026-12-20',
      spendDays: 5,
    });
    const requestId = created.body.id as number;
    await t.as(People.manager).post(`/requests/${requestId}/approve`);
    await t.as(People.control).post(`/requests/${requestId}/authorize`);
    const delivered = await t.as(People.treasury).post(`/requests/${requestId}/deliver`);
    const id = delivered.body.settlementId as number;
    await t.as(People.user).post(`/settlements/${id}/lines`, {
      documentTypeId: 1,
      documentNumber: 'F-001',
      documentDate: '2026-12-08',
      totalAmount: total,
      vatAmount: '0',
      expenseTypeId: 4,
    });
    await t.as(People.user).post(`/settlements/${id}/submit`);
    await t.as(People.manager).post(`/settlements/${id}/approve`);
    await t.as(People.manager).post(`/settlements/${id}/send`);
    return id;
  };

  describe('scope', () => {
    it('counts requests only inside the read scope of each role', async () => {
      await sentToControl('300');
      // One request still in Editing: Control and Treasury must not count it.
      await t.as(People.user).post('/requests', {
        title: 'En edición',
        description: 'x',
        amount: '100',
        breakdownId: 2,
        lineId: 1,
        neededDate: '2026-12-20',
        spendDays: 5,
      });
      const user = await t.prisma.person.findFirstOrThrow({ where: { email: People.user } });
      const manager = await t.prisma.person.findFirstOrThrow({ where: { email: People.manager } });
      const expected = {
        [People.user]: await t.prisma.fundsRequest.count({ where: { requesterId: user.id } }),
        [People.manager]: await t.prisma.fundsRequest.count({
          where: { requester: { departmentId: manager.departmentId } },
        }),
        [People.control]: await t.prisma.fundsRequest.count({
          where: { status: { in: [1, 5, 2] } },
        }),
        [People.treasury]: await t.prisma.fundsRequest.count({ where: { status: { in: [5, 2] } } }),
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

    it('lets every business role read the three reports', async () => {
      for (const who of Object.values(People)) {
        for (const path of ['requests', 'settlements', 'dashboard']) {
          expect((await get(who, `/reports/${path}`)).status, `${who} ${path}`).toBe(200);
        }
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
      await sentToControl('300');
      const none = await get(People.admin, '/reports/requests?from=2030-01-01&to=2030-12-31');
      expect(none.body.total).toEqual({ count: 0, amount: '0.00' });
      const noSettlements = await get(People.admin, '/reports/settlements?from=2030-01-01');
      expect(noSettlements.body.total.count).toBe(0);
      const today = await get(People.admin, '/reports/requests?from=2026-12-07&to=2026-12-07');
      expect(today.body.total.count).toBeGreaterThan(0);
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
      await sentToControl('300', '300');
      const after = (await get(People.admin, '/reports/requests')).body;
      expect(after.total.count - before.total.count).toBe(1);
      expect(money(after.total.amount) - money(before.total.amount)).toBe(30000);
      const comercial = after.byDepartment.find((d: { name: string }) => d.name === 'COMERCIAL');
      expect(comercial.departmentId).toBeTypeOf('number');
      const line = after.byLine.find(
        (l: { breakdownId: number; lineId: number }) => l.breakdownId === 2 && l.lineId === 1,
      );
      expect(line.label).toBe('Gastos de representación · Atenciones a clientes');
    });

    it('moves a settlement from in progress to executed and adds the reimbursement', async () => {
      const before = (await get(People.admin, '/reports/dashboard')).body;
      const id = await sentToControl('350');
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
      const id = await sentToControl('250');
      await t.as(People.control).post(`/settlements/${id}/authorize`, {});
      const after = (await get(People.admin, '/reports/settlements')).body;
      expect(after.deductions.count - before.deductions.count).toBe(1);
      expect(money(after.deductions.amount) - money(before.deductions.amount)).toBe(5000);
      const find = (report: typeof after) =>
        report.byLine.find(
          (l: { breakdownId: number; lineId: number }) => l.breakdownId === 2 && l.lineId === 1,
        );
      expect(money(find(after).amount) - money(find(before)?.amount ?? '0')).toBe(25000);
      const authorized = after.byStatus.find((s: { status: number }) => s.status === 2);
      expect(authorized.count).toBeGreaterThan(0);
    });

    it('counts observed, rejected and cancelled by entity', async () => {
      const before = (await get(People.admin, '/reports/dashboard')).body;
      const create = async () =>
        (
          await t.as(People.user).post('/requests', {
            title: 'x',
            description: 'x',
            amount: '100',
            breakdownId: 2,
            lineId: 1,
            neededDate: '2026-12-20',
            spendDays: 5,
          })
        ).body.id as number;
      const cancelled = await create();
      await t.as(People.user).post(`/requests/${cancelled}/cancel`);
      const rejected = await create();
      await t.as(People.manager).post(`/requests/${rejected}/reject`);
      const observed = await create();
      await t.as(People.manager).post(`/requests/${observed}/observe`, { text: 'Revisar' });
      const after = (await get(People.admin, '/reports/dashboard')).body;
      expect(after.cancelled.requests - before.cancelled.requests).toBe(1);
      expect(after.rejected.requests - before.rejected.requests).toBe(1);
      expect(after.observed.requests - before.observed.requests).toBe(1);
      const requestStatuses = (await get(People.admin, '/reports/requests')).body.byStatus.map(
        (s: { status: number }) => s.status,
      );
      expect(requestStatuses).toEqual(
        expect.arrayContaining([
          RequestStatus.Cancelled,
          RequestStatus.Rejected,
          RequestStatus.Observed,
        ]),
      );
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

      const id = await sentToControl('300');
      const requestsBefore = (await get(People.admin, '/reports/requests')).body;
      const settlementsBefore = (await get(People.admin, '/reports/settlements')).body;
      const created = await t.as(People.user).post('/requests', {
        title: 'x',
        description: 'x',
        amount: '100',
        breakdownId: 2,
        lineId: 1,
        neededDate: '2026-12-20',
        spendDays: 5,
      });
      await t.as(People.manager).post(`/requests/${created.body.id}/reject`);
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
      const admin = (await get(People.admin, '/reports/dashboard')).body;
      const treasury = (await get(People.treasury, '/reports/dashboard')).body;
      expect(treasury.executed.settlements).toBe(0);
      expect(treasury.observed.requests).toBe(0);
      expect(admin.executed.settlements).toBeGreaterThan(0);
    });
  });
});
