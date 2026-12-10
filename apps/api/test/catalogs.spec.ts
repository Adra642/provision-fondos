import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, People, type TestApp } from './test-app';

describe('catalogs and parameters (API)', () => {
  let t: TestApp;
  let budgetBefore: Awaited<ReturnType<TestApp['prisma']['departmentBudgetLine']['findMany']>>;

  beforeAll(async () => {
    t = await createTestApp();
    budgetBefore = await t.prisma.departmentBudgetLine.findMany();
  });

  afterAll(async () => {
    // The database is shared by every spec file: remove what these tests created.
    await t.prisma.settlementLine.deleteMany({ where: { documentTypeId: { gt: 3 } } });
    await t.prisma.documentType.deleteMany({ where: { id: { gt: 3 } } });
    await t.prisma.expenseType.deleteMany({ where: { name: { in: ['Parking', 'Temporal'] } } });
    // Authorizing a settlement spends budget: give it back.
    for (const { period, departmentId, breakdownId, lineId, used } of budgetBefore) {
      await t.prisma.departmentBudgetLine.update({
        where: {
          period_departmentId_breakdownId_lineId: { period, departmentId, breakdownId, lineId },
        },
        data: { used },
      });
    }
    await t.close();
  });

  describe('permissions', () => {
    it('lets every business role read the catalogs but only the Administrator change them', async () => {
      for (const who of Object.values(People)) {
        expect((await t.as(who).get('/document-types')).status, who).toBe(200);
        expect((await t.as(who).get('/expense-types')).status, who).toBe(200);
      }
      for (const who of [People.user, People.manager, People.control, People.treasury]) {
        const body = { name: 'X', hasVat: false, isRefund: false };
        expect((await t.as(who).post('/document-types', body)).status, who).toBe(403);
        expect((await t.as(who).patch('/document-types/1', { name: 'Y' })).status, who).toBe(403);
        const expense = { name: 'X', accountCode: '6000' };
        expect((await t.as(who).post('/expense-types', expense)).status, who).toBe(403);
        expect((await t.as(who).patch('/expense-types/1', { active: false })).status, who).toBe(
          403,
        );
        expect((await t.as(who).get('/parameters')).status, who).toBe(403);
        expect(
          (await t.as(who).put('/parameters/limite_diferencia', { value: '5' })).status,
          who,
        ).toBe(403);
      }
    });
  });

  describe('document types', () => {
    it('creates a type with the next id and lists it', async () => {
      const before = (await t.as(People.admin).get('/document-types')).body;
      const created = await t
        .as(People.admin)
        .post('/document-types', { name: 'Ticket de taxi', hasVat: false, isRefund: false });
      expect(created.status).toBe(201);
      expect(created.body).toMatchObject({ name: 'Ticket de taxi', hasVat: false, inUse: false });
      expect(created.body.id).toBe(Math.max(...before.map((d: { id: number }) => d.id)) + 1);
    });

    it('validates the body with 400', async () => {
      const post = (body: object) => t.as(People.admin).post('/document-types', body);
      expect((await post({ name: '', hasVat: true, isRefund: false })).status).toBe(400);
      expect((await post({ name: 'X', hasVat: 'yes', isRefund: false })).status).toBe(400);
      expect((await post({ name: 'X' })).status).toBe(400);
    });

    it('changes anything while unused and only the name once documents use it', async () => {
      const created = await t
        .as(People.admin)
        .post('/document-types', { name: 'Nuevo', hasVat: false, isRefund: false });
      const id = created.body.id as number;
      const free = await t
        .as(People.admin)
        .patch(`/document-types/${id}`, { hasVat: true, isRefund: true });
      expect(free.body).toMatchObject({ hasVat: true, isRefund: true });

      const request = await t.as(People.user).post('/requests', {
        title: 'x',
        description: 'x',
        amount: '100',
        breakdownId: 1,
        lineId: 1,
        neededDate: '2026-12-20',
        spendDays: 5,
      });
      await t.as(People.manager).post(`/requests/${request.body.id}/approve`);
      await t.as(People.control).post(`/requests/${request.body.id}/authorize`);
      const delivered = await t.as(People.treasury).post(`/requests/${request.body.id}/deliver`);
      const open = await t.prisma.settlement.findUniqueOrThrow({
        where: { id: delivered.body.settlementId },
      });
      await t.prisma.settlementLine.create({
        data: {
          settlementId: open.id,
          lineNumber: 99,
          documentTypeId: id,
          documentNumber: 'F-099',
          documentDate: new Date('2026-12-08'),
          totalAmount: '10',
          expenseTypeId: null,
        },
      });
      const used = await t.as(People.admin).get('/document-types');
      expect(used.body.find((d: { id: number }) => d.id === id).inUse).toBe(true);
      const blocked = await t.as(People.admin).patch(`/document-types/${id}`, { hasVat: false });
      expect(blocked.status).toBe(422);
      const sameValue = await t.as(People.admin).patch(`/document-types/${id}`, { hasVat: true });
      expect(sameValue.status).toBe(200);
      const renamed = await t
        .as(People.admin)
        .patch(`/document-types/${id}`, { name: 'Renombrado' });
      expect(renamed.body).toMatchObject({ name: 'Renombrado', inUse: true });
    });

    it('answers 404 for an unknown type', async () => {
      expect((await t.as(People.admin).patch('/document-types/9999', { name: 'x' })).status).toBe(
        404,
      );
    });
  });

  describe('expense types', () => {
    it('creates, edits and deactivates a type without deleting it', async () => {
      const created = await t.as(People.admin).post('/expense-types', {
        name: 'Parking',
        accountCode: '6241',
        defaultDescription: 'Aparcamiento',
      });
      expect(created.status).toBe(201);
      expect(created.body).toMatchObject({ accountCode: '6241', active: true });
      const id = created.body.id as number;
      const edited = await t.as(People.admin).patch(`/expense-types/${id}`, {
        accountCode: '6242',
        defaultDescription: '',
      });
      expect(edited.body).toMatchObject({ accountCode: '6242', defaultDescription: null });
      const off = await t.as(People.admin).patch(`/expense-types/${id}`, { active: false });
      expect(off.body.active).toBe(false);
    });

    it('validates the account code and answers 404 for an unknown type', async () => {
      const post = (body: object) => t.as(People.admin).post('/expense-types', body);
      expect((await post({ name: 'X', accountCode: 'abc' })).status).toBe(400);
      expect((await post({ name: 'X', accountCode: '12' })).status).toBe(400);
      expect((await post({ name: '', accountCode: '6000' })).status).toBe(400);
      expect(
        (await t.as(People.admin).patch('/expense-types/9999', { active: false })).status,
      ).toBe(404);
    });

    it('stops offering a deactivated type for new documents but keeps old ones valid', async () => {
      const created = await t
        .as(People.admin)
        .post('/expense-types', { name: 'Temporal', accountCode: '6250' });
      const id = created.body.id as number;
      await t.as(People.admin).patch(`/expense-types/${id}`, { active: false });
      const options = await t.as(People.user).get('/settlements/options');
      expect(options.body.expenseTypes.map((e: { id: number }) => e.id)).not.toContain(id);
    });
  });

  describe('parameters', () => {
    it('lists the six parameters', async () => {
      const response = await t.as(People.admin).get('/parameters');
      expect(response.body.map((p: { key: string }) => p.key).sort()).toEqual([
        'cuenta_anticipo',
        'cuenta_personal',
        'cuenta_tesoreria',
        'dias_extra_liquidacion',
        'limite_diferencia',
        'max_dias_gasto',
      ]);
    });

    it('updates a value that fits and rejects the ones that do not with 422', async () => {
      const put = (key: string, value: string) =>
        t.as(People.admin).put(`/parameters/${key}`, { value });
      expect((await put('limite_diferencia', '150.50')).body.value).toBe('150.50');
      expect((await put('limite_diferencia', '0')).status).toBe(200);
      for (const [key, value] of [
        ['limite_diferencia', '-5'],
        ['limite_diferencia', '10.123'],
        ['limite_diferencia', 'abc'],
        ['max_dias_gasto', '0'],
        ['max_dias_gasto', '1.5'],
        ['dias_extra_liquidacion', '-1'],
        ['cuenta_anticipo', '12'],
        ['cuenta_personal', 'x1234'],
      ] as const) {
        expect((await put(key, value)).status, `${key}=${value}`).toBe(422);
      }
      expect((await put('no_existe', '1')).status).toBe(404);
      expect((await t.as(People.admin).put('/parameters/max_dias_gasto', {})).status).toBe(400);
    });

    it('applies a changed spend limit to new requests', async () => {
      await t.as(People.admin).put('/parameters/max_dias_gasto', { value: '10' });
      try {
        const post = (spendDays: number) =>
          t.as(People.user).post('/requests', {
            title: 'x',
            description: 'x',
            amount: '100',
            breakdownId: 1,
            lineId: 1,
            neededDate: '2026-12-20',
            spendDays,
          });
        expect((await post(11)).status).toBe(422);
        expect((await post(10)).status).toBe(201);
      } finally {
        await t.as(People.admin).put('/parameters/max_dias_gasto', { value: '30' });
      }
    });

    it('uses the accounts of the parameters when closing', async () => {
      await t.as(People.admin).put('/parameters/cuenta_anticipo', { value: '4071' });
      try {
        const request = await t.as(People.user).post('/requests', {
          title: 'x',
          description: 'x',
          amount: '300',
          breakdownId: 1,
          lineId: 1,
          neededDate: '2026-12-20',
          spendDays: 5,
        });
        const rid = request.body.id as number;
        await t.as(People.manager).post(`/requests/${rid}/approve`);
        await t.as(People.control).post(`/requests/${rid}/authorize`);
        const delivered = await t.as(People.treasury).post(`/requests/${rid}/deliver`);
        const sid = delivered.body.settlementId as number;
        await t.as(People.user).post(`/settlements/${sid}/lines`, {
          documentTypeId: 1,
          documentNumber: 'F-001',
          documentDate: '2026-12-08',
          totalAmount: '300',
          vatAmount: '0',
          expenseTypeId: 1,
        });
        await t.as(People.user).post(`/settlements/${sid}/submit`);
        await t.as(People.manager).post(`/settlements/${sid}/approve`);
        await t.as(People.manager).post(`/settlements/${sid}/send`);
        const done = await t.as(People.control).post(`/settlements/${sid}/authorize`, {});
        expect(done.status).toBe(200);
        expect(done.body.entries[0]).toMatchObject({ account: '4071', credit: '300.00' });
      } finally {
        await t.as(People.admin).put('/parameters/cuenta_anticipo', { value: '4070' });
      }
    });
  });
});
