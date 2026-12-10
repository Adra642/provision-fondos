import { PersonStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, People, type TestApp } from './test-app';

describe('administration (API)', () => {
  let t: TestApp;
  let comercialId: number;

  beforeAll(async () => {
    t = await createTestApp();
    comercialId = (await t.prisma.department.findUniqueOrThrow({ where: { name: 'COMERCIAL' } }))
      .id;
  });

  afterAll(async () => {
    await t.close();
  });

  it('is closed to everybody but the Administrator', async () => {
    for (const who of [People.user, People.manager, People.control, People.treasury]) {
      expect((await t.as(who).get('/users')).status).toBe(403);
      expect((await t.as(who).get('/departments')).status).toBe(403);
      expect((await t.as(who).patch('/users/1', { isAdmin: true })).status).toBe(403);
      expect((await t.as(who).put('/budgets/lines', {})).status).toBe(403);
    }
  });

  it('lets Control read budgets but not change them', async () => {
    const response = await t
      .as(People.control)
      .get(`/budgets?period=2026&departmentId=${comercialId}`);
    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThan(0);
    expect(response.body[0]).toHaveProperty('available');
  });

  describe('users', () => {
    it('lists people and assigns a department to a pending account', async () => {
      const pending = await t.prisma.person.create({ data: { email: 'pendiente@fondos.test' } });
      const response = await t
        .as(People.admin)
        .patch(`/users/${pending.id}`, { departmentId: comercialId });
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ departmentName: 'COMERCIAL', status: 0 });
      const list = await t.as(People.admin).get('/users');
      expect(list.body.map((u: { email: string }) => u.email)).toContain('pendiente@fondos.test');
    });

    it('refuses to move or deactivate someone who manages a department', async () => {
      const manager = await t.prisma.person.findFirstOrThrow({ where: { email: People.manager } });
      const move = await t.as(People.admin).patch(`/users/${manager.id}`, { departmentId: null });
      expect(move.status).toBe(422);
      const off = await t
        .as(People.admin)
        .patch(`/users/${manager.id}`, { status: PersonStatus.Inactive });
      expect(off.status).toBe(422);
    });

    it('rejects unknown departments and invalid bodies', async () => {
      const person = await t.prisma.person.findFirstOrThrow({ where: { email: People.user } });
      expect(
        (await t.as(People.admin).patch(`/users/${person.id}`, { departmentId: 9999 })).status,
      ).toBe(422);
      expect(
        (await t.as(People.admin).patch(`/users/${person.id}`, { documentType: 7 })).status,
      ).toBe(400);
      expect((await t.as(People.admin).patch('/users/99999', { isAdmin: true })).status).toBe(404);
    });

    it('reactivates the same record instead of creating another', async () => {
      const person = await t.prisma.person.create({
        data: { email: 'vuelve@fondos.test', departmentId: comercialId },
      });
      const set = (id: number, status: number) =>
        t.as(People.admin).patch(`/users/${id}`, { status });
      expect((await set(person.id, PersonStatus.Inactive)).status).toBe(200);
      expect((await set(person.id, PersonStatus.Active)).body.id).toBe(person.id);
      expect(await t.prisma.person.count({ where: { email: 'vuelve@fondos.test' } })).toBe(1);
      expect((await t.as(People.admin).post(`/users/${person.id}/rehire`)).status).toBe(404);
    });

    it('does not reactivate an old copy while another record is active', async () => {
      const data = { email: 'copia@fondos.test', departmentId: comercialId };
      const old = await t.prisma.person.create({
        data: { ...data, status: PersonStatus.Inactive },
      });
      await t.prisma.person.create({ data });
      const response = await t
        .as(People.admin)
        .patch(`/users/${old.id}`, { status: PersonStatus.Active });
      expect(response.status).toBe(422);
    });
  });

  describe('departments', () => {
    it('creates a department without manager and refuses duplicate names', async () => {
      const created = await t.as(People.admin).post('/departments', { name: 'LOGISTICA' });
      expect(created.status).toBe(201);
      expect(created.body).toMatchObject({ name: 'LOGISTICA', managerId: null, memberCount: 0 });
      expect((await t.as(People.admin).post('/departments', { name: 'LOGISTICA' })).status).toBe(
        409,
      );
      expect((await t.as(People.admin).post('/departments', { name: '' })).status).toBe(400);
    });

    it('assigns a manager only among active members of the department', async () => {
      const dept = (await t.as(People.admin).post('/departments', { name: 'COMPRAS' })).body;
      const outsider = await t.prisma.person.findFirstOrThrow({ where: { email: People.user } });
      const bad = await t
        .as(People.admin)
        .patch(`/departments/${dept.id}`, { managerId: outsider.id });
      expect(bad.status).toBe(422);
      const member = await t.prisma.person.create({
        data: { email: 'jefa.compras@fondos.test', departmentId: dept.id },
      });
      const ok = await t
        .as(People.admin)
        .patch(`/departments/${dept.id}`, { managerId: member.id });
      expect(ok.status).toBe(200);
      expect(ok.body.managerId).toBe(member.id);
    });
  });

  describe('budgets', () => {
    const key = () => ({ period: 2026, departmentId: comercialId, breakdownId: 3, lineId: 1 });

    // The database is shared by every test file: leave the seeded budget as it was.
    let budgets: Awaited<ReturnType<TestApp['prisma']['departmentBudget']['findMany']>>;
    let lines: Awaited<ReturnType<TestApp['prisma']['departmentBudgetLine']['findMany']>>;

    beforeAll(async () => {
      budgets = await t.prisma.departmentBudget.findMany({ where: { period: 2026 } });
      lines = await t.prisma.departmentBudgetLine.findMany({ where: { period: 2026 } });
    });

    afterAll(async () => {
      for (const { period, departmentId, breakdownId, status } of budgets) {
        await t.prisma.departmentBudget.update({
          where: { period_departmentId_breakdownId: { period, departmentId, breakdownId } },
          data: { status },
        });
      }
      for (const { period, departmentId, breakdownId, lineId, ...amounts } of lines) {
        await t.prisma.departmentBudgetLine.update({
          where: {
            period_departmentId_breakdownId_lineId: { period, departmentId, breakdownId, lineId },
          },
          data: { allocated: amounts.allocated, extension: amounts.extension, used: amounts.used },
        });
      }
    });

    it('creates budgets for a new year and updates amounts', async () => {
      const put = (body: object) => t.as(People.admin).put('/budgets/lines', body);
      expect(
        (await put({ ...key(), period: 2027, allocated: '1000', extension: '0' })).status,
      ).toBe(204);
      const rows = await t.as(People.admin).get(`/budgets?period=2027&departmentId=${comercialId}`);
      expect(rows.body[0]).toMatchObject({
        allocated: '1000.00',
        available: '1000.00',
        periodStatus: 0,
      });
    });

    it('requires year and department and returns only that department', async () => {
      const get = (query: string) => t.as(People.admin).get(`/budgets${query}`);
      expect((await get('')).status).toBe(400);
      expect((await get('?period=2026')).status).toBe(400);
      expect((await get(`?departmentId=${comercialId}`)).status).toBe(400);
      const rows = await get(`?period=2026&departmentId=${comercialId}`);
      const ids = new Set(rows.body.map((r: { departmentId: number }) => r.departmentId));
      expect([...ids]).toEqual([comercialId]);
    });

    it('never lets the total drop below what is already used', async () => {
      await t.prisma.departmentBudgetLine.update({
        where: { period_departmentId_breakdownId_lineId: key() },
        data: { used: '800' },
      });
      const lower = await t
        .as(People.admin)
        .put('/budgets/lines', { ...key(), allocated: '500', extension: '0' });
      expect(lower.status).toBe(422);
      const equal = await t
        .as(People.admin)
        .put('/budgets/lines', { ...key(), allocated: '800', extension: '0' });
      expect(equal.status).toBe(204);
    });

    it('rejects lines outside the catalog and invalid amounts', async () => {
      const put = (body: object) => t.as(People.admin).put('/budgets/lines', body);
      expect((await put({ ...key(), breakdownId: 9, lineId: 9, allocated: '10' })).status).toBe(
        422,
      );
      expect((await put({ ...key(), allocated: '10.999' })).status).toBe(400);
      expect((await put({ ...key(), departmentId: 9999, allocated: '10' })).status).toBe(422);
    });

    it('closes a period so its lines stop counting for authorizations', async () => {
      const close = await t.as(People.admin).patch('/budgets/status', {
        period: 2026,
        departmentId: comercialId,
        breakdownId: 2,
        status: 1,
      });
      expect(close.status).toBe(204);
      const rows = await t.as(People.admin).get(`/budgets?period=2026&departmentId=${comercialId}`);
      const closed = rows.body.find(
        (r: { departmentId: number; breakdownId: number }) =>
          r.departmentId === comercialId && r.breakdownId === 2,
      );
      expect(closed.periodStatus).toBe(1);
      const missing = await t.as(People.admin).patch('/budgets/status', {
        period: 1999,
        departmentId: comercialId,
        breakdownId: 2,
        status: 1,
      });
      expect(missing.status).toBe(404);
    });
  });
});
