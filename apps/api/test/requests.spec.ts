import { RequestStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { requestInput, snapshotBudget } from './flows';
import { createTestApp, People, type TestApp } from './test-app';

describe('funds requests (API)', () => {
  let t: TestApp;
  let restoreBudget: () => Promise<void>;

  beforeAll(async () => {
    t = await createTestApp();
    restoreBudget = await snapshotBudget(t.prisma);
  });

  afterAll(async () => {
    await restoreBudget();
    await t.close();
  });

  const create = async (overrides: Record<string, unknown> = {}): Promise<number> => {
    const response = await t.as(People.user).post('/requests', requestInput(overrides));
    expect(response.status).toBe(201);
    return response.body.id as number;
  };
  const act = (who: string, id: number, action: string, body?: object) =>
    t.as(who).post(`/requests/${id}/${action}`, body);
  const status = async (id: number) =>
    (await t.as(People.admin).get(`/requests/${id}`)).body.status as number;

  describe('creation', () => {
    it('creates a request in Editing with history and the requester actions', async () => {
      const response = await t.as(People.user).post('/requests', requestInput());
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        status: RequestStatus.Editing,
        amount: '300.00',
        requestDate: '2026-12-07',
        allowedActions: ['edit', 'cancel'],
      });
      expect(response.body.history).toHaveLength(1);
    });

    it('does not let a manager, Control or Treasury create requests', async () => {
      for (const who of [People.manager, People.control, People.treasury]) {
        expect((await t.as(who).post('/requests', requestInput())).status).toBe(403);
      }
    });

    it('rejects invalid bodies with 400 and broken rules with 422', async () => {
      const post = (body: object) => t.as(People.user).post('/requests', body);
      expect((await post(requestInput({ amount: '10.5' }))).status).toBe(400);
      expect((await post(requestInput({ amount: '0' }))).status).toBe(400);
      expect((await post(requestInput({ title: '' }))).status).toBe(400);
      expect((await post(requestInput({ spendDays: 31 }))).status).toBe(422);
      expect((await post(requestInput({ breakdownId: 9, lineId: 9 }))).status).toBe(422);
    });

    it('blocks creation with 422 while the department has no manager', async () => {
      const dept = await t.prisma.department.findUniqueOrThrow({ where: { name: 'COMERCIAL' } });
      await t.prisma.department.update({ where: { id: dept.id }, data: { managerId: null } });
      try {
        expect((await t.as(People.user).post('/requests', requestInput())).status).toBe(422);
      } finally {
        const manager = await t.prisma.person.findFirstOrThrow({
          where: { email: People.manager },
        });
        await t.prisma.department.update({
          where: { id: dept.id },
          data: { managerId: manager.id },
        });
      }
    });
  });

  describe('lifecycle', () => {
    it('runs the whole happy path from Editing to Delivered and opens the settlement', async () => {
      const id = await create({ spendDays: 5 });
      expect((await act(People.manager, id, 'approve')).body.status).toBe(RequestStatus.Approved);
      expect((await act(People.control, id, 'authorize')).body.status).toBe(
        RequestStatus.Authorized,
      );
      const delivered = await act(People.treasury, id, 'deliver');
      expect(delivered.status).toBe(200);
      expect(delivered.body).toMatchObject({
        status: RequestStatus.Delivered,
        deliveryDate: '2026-12-07',
        maxSpendDate: '2026-12-12',
        maxSettlementDate: '2026-12-22',
      });
      expect(delivered.body.settlementId).toBeTypeOf('number');
      const settlement = await t.prisma.settlement.findUniqueOrThrow({
        where: { id: delivered.body.settlementId },
      });
      expect(settlement).toMatchObject({ requestId: id, status: 0 });
      const history = delivered.body.history.map(
        (h: { fromStatus: number | null; toStatus: number }) => [h.fromStatus, h.toStatus],
      );
      expect(history).toEqual([
        [null, 0],
        [0, 1],
        [1, 5],
        [5, 2],
      ]);
    });

    it('requires an observation, returns the request to the requester and accepts a reply', async () => {
      const id = await create();
      expect((await act(People.manager, id, 'observe', {})).status).toBe(400);
      const observed = await act(People.manager, id, 'observe', {
        text: 'Falta detalle del viaje',
      });
      expect(observed.body.status).toBe(RequestStatus.Observed);
      expect(observed.body.observations[0]).toMatchObject({
        text: 'Falta detalle del viaje',
        reply: null,
      });
      expect(observed.body.allowedActions).toEqual(['approve', 'observe', 'reject']);
      const edited = await t
        .as(People.user)
        .put(
          `/requests/${id}`,
          requestInput({ title: 'Viaje corregido', reply: 'Añadido el detalle' }),
        );
      expect(edited.status).toBe(200);
      expect(edited.body).toMatchObject({
        status: RequestStatus.Editing,
        title: 'Viaje corregido',
      });
      expect(edited.body.observations[0].reply).toBe('Añadido el detalle');
    });

    it('allows observing again from Observed and approving afterwards', async () => {
      const id = await create();
      await act(People.manager, id, 'observe', { text: 'Uno' });
      expect((await act(People.manager, id, 'observe', { text: 'Dos' })).body.status).toBe(
        RequestStatus.Observed,
      );
      expect((await act(People.manager, id, 'approve')).body.status).toBe(RequestStatus.Approved);
    });

    it('lets the requester cancel and the manager reject, both final', async () => {
      const cancelled = await create();
      expect((await act(People.user, cancelled, 'cancel')).body.status).toBe(
        RequestStatus.Cancelled,
      );
      const rejected = await create();
      expect((await act(People.manager, rejected, 'reject')).body.status).toBe(
        RequestStatus.Rejected,
      );
      for (const id of [cancelled, rejected]) {
        expect((await act(People.manager, id, 'approve')).status).toBe(409);
        expect((await t.as(People.user).put(`/requests/${id}`, requestInput())).status).toBe(409);
      }
    });
  });

  describe('permissions and states', () => {
    it('answers 403 when the caller is not the actor of the transition', async () => {
      const id = await create();
      expect((await act(People.user, id, 'approve')).status).toBe(403);
      const visibleToControl = await create();
      await act(People.manager, visibleToControl, 'approve');
      expect((await act(People.control, visibleToControl, 'approve')).status).toBe(403);
      expect((await act(People.control, id, 'approve')).status).toBe(404);
      expect((await act(People.manager, id, 'authorize')).status).toBe(403);
      expect((await act(People.treasury, visibleToControl, 'authorize')).status).toBe(403);
      expect((await act(People.manager, id, 'cancel')).status).toBe(403);
      expect(await status(id)).toBe(RequestStatus.Editing);
    });

    it('answers 409 when the status does not allow the action', async () => {
      const id = await create();
      expect((await act(People.control, id, 'authorize')).status).toBe(404);
      await act(People.manager, id, 'approve');
      expect((await act(People.manager, id, 'approve')).status).toBe(409);
      expect((await act(People.user, id, 'cancel')).status).toBe(409);
      expect((await t.as(People.user).put(`/requests/${id}`, requestInput())).status).toBe(409);
      expect((await act(People.treasury, id, 'deliver')).status).toBe(404);
      await act(People.control, id, 'authorize');
      expect((await act(People.control, id, 'authorize')).status).toBe(409);
    });

    it('hides requests outside the caller scope with 404', async () => {
      const id = await create();
      for (const who of [People.control, People.treasury]) {
        expect((await t.as(who).get(`/requests/${id}`)).status).toBe(404);
        const list = await t.as(who).get('/requests');
        expect(list.body.map((r: { id: number }) => r.id)).not.toContain(id);
      }
      await act(People.manager, id, 'approve');
      expect((await t.as(People.control).get(`/requests/${id}`)).status).toBe(200);
      expect((await t.as(People.treasury).get(`/requests/${id}`)).status).toBe(404);
    });

    it('keeps one General user out of the requests of another', async () => {
      const id = await create();
      const other = t.as(People.otherUser);
      expect((await other.get(`/requests/${id}`)).status).toBe(404);
      expect((await other.put(`/requests/${id}`, requestInput())).status).toBe(404);
      expect((await other.post(`/requests/${id}/cancel`)).status).toBe(404);
      expect((await other.post(`/requests/${id}/approve`)).status).toBe(403);
      const list = await other.get('/requests');
      expect(list.body.map((r: { id: number }) => r.id)).not.toContain(id);
      expect(await status(id)).toBe(RequestStatus.Editing);
    });

    it('lets the requester edit while Editing and nobody else', async () => {
      const id = await create();
      const edited = await t
        .as(People.user)
        .put(`/requests/${id}`, requestInput({ amount: '450' }));
      expect(edited.body).toMatchObject({ status: RequestStatus.Editing, amount: '450.00' });
      expect((await t.as(People.manager).put(`/requests/${id}`, requestInput())).status).toBe(403);
    });
  });

  describe('budget check on authorization', () => {
    it('keeps the request Approved with a 422 and the balance when it is not enough, then passes after an extension', async () => {
      const id = await create({ amount: '30000' });
      await act(People.manager, id, 'approve');
      const refused = await act(People.control, id, 'authorize');
      expect(refused.status).toBe(422);
      expect(refused.body.details).toEqual({ available: '25000.00', requested: '30000.00' });
      expect(await status(id)).toBe(RequestStatus.Approved);

      const comercial = await t.prisma.department.findUniqueOrThrow({
        where: { name: 'COMERCIAL' },
      });
      const extend = await t.as(People.admin).put('/budgets/lines', {
        period: 2026,
        departmentId: comercial.id,
        breakdownId: 1,
        lineId: 1,
        allocated: '5000',
        extension: '5000',
      });
      expect(extend.status).toBe(204);
      expect((await act(People.control, id, 'authorize')).body.status).toBe(
        RequestStatus.Authorized,
      );
    });

    it('authorizes when the balance equals the amount', async () => {
      const comercial = await t.prisma.department.findUniqueOrThrow({
        where: { name: 'COMERCIAL' },
      });
      const rows = await t.prisma.departmentBudgetLine.findMany({
        where: { period: 2026, departmentId: comercial.id },
      });
      const available = rows.reduce(
        (sum, r) => sum + Number(r.allocated) + Number(r.extension) - Number(r.used),
        0,
      );
      const id = await create({ amount: String(available) });
      await act(People.manager, id, 'approve');
      expect((await act(People.control, id, 'authorize')).status).toBe(200);
    });
  });

  describe('inbox', () => {
    it('shows each person only what waits for their action', async () => {
      const id = await create({ title: 'Bandeja' });
      const ids = async (who: string) =>
        (await t.as(who).get('/requests?inbox=true')).body.map(
          (r: { id: number }) => r.id,
        ) as number[];
      expect(await ids(People.manager)).toContain(id);
      expect(await ids(People.user)).not.toContain(id);
      await act(People.manager, id, 'observe', { text: 'Revisar' });
      expect(await ids(People.user)).toContain(id);
      await act(People.user, id, 'cancel');
      expect(await ids(People.manager)).not.toContain(id);
    });
  });

  it('serves the request options to a General user only', async () => {
    const response = await t.as(People.user).get('/requests/options');
    expect(response.status).toBe(200);
    expect(response.body.maxSpendDays).toBe(30);
    expect(response.body.lines).toHaveLength(5);
    expect((await t.as(People.manager).get('/requests/options')).status).toBe(403);
  });
});
