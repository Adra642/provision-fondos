import { RECEIPT_MAX_BYTES, SettlementStatus } from '@provision/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, People, type TestApp } from './test-app';

const INVOICE = 1;
const TICKET = 2;
const REFUND = 3;
const TRANSPORT = 1;

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

const line = (overrides: Record<string, unknown> = {}) => ({
  documentTypeId: INVOICE,
  documentNumber: 'F-001',
  documentDate: '2026-12-08',
  totalAmount: '121.00',
  vatAmount: '21.00',
  expenseTypeId: TRANSPORT,
  ...overrides,
});

describe('settlements (API)', () => {
  let t: TestApp;

  const setLimit = (value: string) =>
    t.prisma.parameter.update({ where: { key: 'limite_diferencia' }, data: { value } });

  beforeAll(async () => {
    t = await createTestApp();
    // These tests are about states and permissions: a wide limit lets any amount be sent.
    await setLimit('100000');
  });

  afterAll(async () => {
    await setLimit('0');
    await t.close();
  });

  /** Runs a request through delivery and returns its open settlement. */
  const openSettlement = async (amount = '300'): Promise<number> => {
    const created = await t.as(People.user).post('/requests', {
      title: 'Viaje a cliente',
      description: 'Visita comercial',
      amount,
      breakdownId: 1,
      lineId: 1,
      neededDate: '2026-12-20',
      spendDays: 5,
    });
    const id = created.body.id as number;
    await t.as(People.manager).post(`/requests/${id}/approve`);
    await t.as(People.control).post(`/requests/${id}/authorize`);
    const delivered = await t.as(People.treasury).post(`/requests/${id}/deliver`);
    return delivered.body.settlementId as number;
  };
  const act = (who: string, id: number, action: string, body?: object) =>
    t.as(who).post(`/settlements/${id}/${action}`, body);
  const addLine = (
    id: number,
    overrides: Record<string, unknown> = {},
    who: string = People.user,
  ) => t.as(who).post(`/settlements/${id}/lines`, line(overrides));
  const detail = async (id: number) => (await t.as(People.admin).get(`/settlements/${id}`)).body;
  /** Settlement with one document, submitted, approved and sent to Control. */
  const sentToControl = async (): Promise<number> => {
    const id = await openSettlement();
    await addLine(id);
    await act(People.user, id, 'submit');
    await act(People.manager, id, 'approve');
    await act(People.manager, id, 'send');
    return id;
  };

  describe('exact amount', () => {
    beforeAll(() => setLimit('0'));
    afterAll(() => setLimit('100000'));

    it.each([
      ['one cent short', '299.99', '-0.01'],
      ['one cent over', '300.01', '0.01'],
      ['4.500 short of a 4.800 request', '300.00', '-4500.00'],
    ])('refuses to submit %s with 422', async (_name, totalAmount, difference) => {
      const id = await openSettlement(difference === '-4500.00' ? '4800' : '300');
      await addLine(id, { totalAmount });
      const refused = await act(People.user, id, 'submit');
      expect(refused.status).toBe(422);
      expect(refused.body.details).toEqual({ difference, limit: '0.00' });
      expect((await detail(id)).status).toBe(SettlementStatus.Editing);
    });

    it('submits when documents match the requested amount, shown in the list', async () => {
      const id = await openSettlement();
      await addLine(id, { totalAmount: '300.00' });
      expect((await act(People.user, id, 'submit')).status).toBe(200);
      const list = await t.as(People.user).get('/settlements');
      expect(list.body.find((s: { id: number }) => s.id === id).requestAmount).toBe('300.00');
    });
  });

  describe('documents', () => {
    it('opens in Editing with the requester actions and no documents', async () => {
      const id = await openSettlement();
      const response = await t.as(People.user).get(`/settlements/${id}`);
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: SettlementStatus.Editing,
        canEditLines: true,
        allowedActions: ['submit'],
        lines: [],
        totals: {
          expenses: '0.00',
          refunds: '0.00',
          requestAmount: '300.00',
          difference: '-300.00',
        },
      });
    });

    it('adds a document using the default description of the expense type', async () => {
      const id = await openSettlement();
      const response = await addLine(id);
      expect(response.status).toBe(201);
      expect(response.body.lines[0]).toMatchObject({
        lineNumber: 1,
        totalAmount: '121.00',
        vatAmount: '21.00',
        status: 0,
        documentNumber: 'F-001',
        expenseTypeName: 'Transporte',
        description: 'Desplazamiento por motivos de trabajo',
        hasReceipt: false,
      });
      const second = await addLine(id, { description: 'Taxi al aeropuerto' });
      expect(second.body.lines[1]).toMatchObject({
        lineNumber: 2,
        description: 'Taxi al aeropuerto',
      });
    });

    it('validates the body with 400 and the catalog rules with 422', async () => {
      const id = await openSettlement();
      expect((await addLine(id, { totalAmount: '0' })).status).toBe(400);
      expect((await addLine(id, { documentNumber: undefined })).status).toBe(400);
      expect((await addLine(id, { documentNumber: '   ' })).status).toBe(400);
      expect((await addLine(id, { documentNumber: 'x'.repeat(31) })).status).toBe(400);
      expect((await addLine(id, { totalAmount: '10.123' })).status).toBe(400);
      expect((await addLine(id, { documentDate: '08/12/2026' })).status).toBe(400);
      expect((await addLine(id, { documentTypeId: 99 })).status).toBe(422);
      expect((await addLine(id, { vatAmount: '200.00' })).status).toBe(422);
      expect((await addLine(id, { documentTypeId: TICKET, vatAmount: '5.00' })).status).toBe(422);
      expect((await addLine(id, { expenseTypeId: null })).status).toBe(422);
      expect((await addLine(id, { expenseTypeId: 999 })).status).toBe(422);
      expect((await detail(id)).lines).toHaveLength(0);
    });

    it('saves documents outside the spending window and only marks them', async () => {
      const id = await openSettlement();
      // Delivered 2026-12-07 with 5 spend days: the window is 2026-12-07 to 2026-12-12.
      const dates = ['2026-12-06', '2026-12-07', '2026-12-12', '2026-12-13'];
      let last = await addLine(id, { documentDate: dates[0] });
      for (const documentDate of dates.slice(1)) last = await addLine(id, { documentDate });
      expect(last.status).toBe(201);
      expect(last.body.lines.map((l: { outsideWindow: boolean }) => l.outsideWindow)).toEqual([
        true,
        false,
        false,
        true,
      ]);
      expect((await act(People.user, id, 'submit')).status).toBe(200);
    });

    it('accepts a document without VAT and a refund without expense type', async () => {
      const id = await openSettlement();
      const ticket = await addLine(id, {
        documentTypeId: TICKET,
        vatAmount: '0',
        totalAmount: '40',
      });
      expect(ticket.status).toBe(201);
      const refund = await addLine(id, {
        documentTypeId: REFUND,
        vatAmount: '0',
        totalAmount: '50',
        expenseTypeId: null,
      });
      expect(refund.status).toBe(201);
      expect(refund.body.lines[1]).toMatchObject({ isRefund: true, expenseTypeId: null });
      expect(refund.body.totals).toMatchObject({
        expenses: '40.00',
        refunds: '50.00',
        difference: '-210.00',
      });
    });

    it('lets only the requester change documents', async () => {
      const id = await openSettlement();
      for (const who of [People.manager, People.control, People.treasury]) {
        expect((await addLine(id, {}, who)).status).toBe(403);
      }
      expect((await t.as(People.admin).post(`/settlements/${id}/lines`, line())).status).toBe(403);
      await addLine(id);
      expect((await t.as(People.manager).delete(`/settlements/${id}/lines/1`)).status).toBe(403);
    });

    it('removes a document and answers 404 for one that does not exist', async () => {
      const id = await openSettlement();
      await addLine(id);
      const removed = await t.as(People.user).delete(`/settlements/${id}/lines/1`);
      expect(removed.status).toBe(200);
      expect(removed.body.lines).toHaveLength(0);
      expect((await t.as(People.user).delete(`/settlements/${id}/lines/1`)).status).toBe(404);
    });

    it('does not renumber: a new document after a removal gets a new number', async () => {
      const id = await openSettlement();
      await addLine(id);
      await addLine(id);
      await t.as(People.user).delete(`/settlements/${id}/lines/2`);
      const added = await addLine(id);
      expect(added.body.lines.map((l: { lineNumber: number }) => l.lineNumber)).toEqual([1, 2]);
    });

    it('blocks changes with 409 once the settlement is out of the requester hands', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      expect((await addLine(id)).status).toBe(409);
      expect((await t.as(People.user).delete(`/settlements/${id}/lines/1`)).status).toBe(409);
      await act(People.manager, id, 'approve');
      expect((await addLine(id)).status).toBe(409);
      await act(People.manager, id, 'send');
      expect((await addLine(id)).status).toBe(409);
    });
  });

  describe('approval cycle', () => {
    it('refuses to submit without an active document', async () => {
      const id = await openSettlement();
      expect((await act(People.user, id, 'submit')).status).toBe(422);
      expect((await detail(id)).status).toBe(SettlementStatus.Editing);
    });

    it('runs submit, approve and send to Control with history and approver', async () => {
      const id = await openSettlement();
      await addLine(id);
      const submitted = await act(People.user, id, 'submit');
      expect(submitted.body.status).toBe(SettlementStatus.PendingApproval);
      expect(submitted.body.canEditLines).toBe(false);
      const approved = await act(People.manager, id, 'approve');
      expect(approved.body.status).toBe(SettlementStatus.Approved);
      const sent = await act(People.manager, id, 'send');
      expect(sent.body.status).toBe(SettlementStatus.SentToControl);
      const row = await t.prisma.settlement.findUniqueOrThrow({ where: { id } });
      expect(row.approverId).not.toBeNull();
      expect(row.approvedAt).not.toBeNull();
      expect(sent.body.history.map((h: { toStatus: number }) => h.toStatus)).toEqual([0, 5, 1, 6]);
    });

    it('reverts an approved settlement to Editing and clears the approval', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      await act(People.manager, id, 'approve');
      const reverted = await act(People.manager, id, 'revert');
      expect(reverted.body.status).toBe(SettlementStatus.Editing);
      const row = await t.prisma.settlement.findUniqueOrThrow({ where: { id } });
      expect(row.approverId).toBeNull();
    });

    it('lets the area observe, the requester correct and submit again', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      expect((await act(People.manager, id, 'observe', {})).status).toBe(400);
      const observed = await act(People.manager, id, 'observe', { text: 'Falta un ticket' });
      expect(observed.body).toMatchObject({
        status: SettlementStatus.Observed,
        observationOrigin: 'AREA',
      });
      expect(observed.body.observations[0].text).toBe('Falta un ticket');
      expect((await detail(id)).canEditLines).toBe(false);
      const mine = await t.as(People.user).get(`/settlements/${id}`);
      expect(mine.body.canEditLines).toBe(true);
      expect(mine.body.allowedActions).toEqual(['submit', 'edit']);
      expect((await addLine(id, { description: 'Ticket extra' })).status).toBe(201);
      const resubmitted = await act(People.user, id, 'submit');
      expect(resubmitted.body.status).toBe(SettlementStatus.PendingApproval);
    });

    it('moves an area observation back to Editing when the requester edits it', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      await act(People.manager, id, 'observe', { text: 'Revisar' });
      const edited = await act(People.user, id, 'edit');
      expect(edited.body).toMatchObject({
        status: SettlementStatus.Editing,
        observationOrigin: null,
      });
    });

    it('lets Control observe, and the manager return it or send it again', async () => {
      const returned = await sentToControl();
      expect((await act(People.control, returned, 'observe', {})).status).toBe(400);
      const observed = await act(People.control, returned, 'observe', { text: 'Soporte ilegible' });
      expect(observed.body).toMatchObject({
        status: SettlementStatus.Observed,
        observationOrigin: 'CONTROL',
      });
      expect((await act(People.user, returned, 'submit')).status).toBe(409);
      expect((await act(People.user, returned, 'edit')).status).toBe(409);
      expect((await addLine(returned)).status).toBe(409);
      const back = await act(People.manager, returned, 'return');
      expect(back.body).toMatchObject({
        status: SettlementStatus.Editing,
        observationOrigin: null,
      });

      const resent = await sentToControl();
      await act(People.control, resent, 'observe', { text: 'Aclarar el importe' });
      const sentAgain = await act(People.manager, resent, 'send');
      expect(sentAgain.body.status).toBe(SettlementStatus.SentToControl);
    });
  });

  describe('rejection', () => {
    it('opens a new settlement in Editing when the manager rejects, in the same operation', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      const rejected = await act(People.manager, id, 'reject');
      expect(rejected.body.status).toBe(SettlementStatus.Rejected);
      const all = await t.prisma.settlement.findMany({
        where: { requestId: rejected.body.requestId },
        orderBy: { id: 'asc' },
      });
      expect(all.map((s) => s.status)).toEqual([4, 0]);
      const next = all[1];
      expect(next?.creatorId).toBe(all[0]?.creatorId);
      const request = await t.as(People.user).get(`/requests/${rejected.body.requestId}`);
      expect(request.body.settlementId).toBe(next?.id);
      expect(request.body.status).toBe(2);
    });

    it('opens a new settlement when Control rejects and keeps the rejected one readable', async () => {
      const id = await sentToControl();
      const rejected = await act(People.control, id, 'reject');
      expect(rejected.body).toMatchObject({
        status: SettlementStatus.Rejected,
        observationOrigin: 'CONTROL',
      });
      const open = await t.prisma.settlement.count({
        where: { requestId: rejected.body.requestId, status: { not: 4 } },
      });
      expect(open).toBe(1);
      expect((await t.as(People.control).get(`/settlements/${id}`)).status).toBe(200);
    });

    it('does not allow a second settlement that is not rejected for the same request', async () => {
      const id = await openSettlement();
      const row = await t.prisma.settlement.findUniqueOrThrow({ where: { id } });
      await expect(
        t.prisma.settlement.create({
          data: { requestId: row.requestId, creatorId: row.creatorId },
        }),
      ).rejects.toThrow();
    });

    it('treats Rejected as final', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      await act(People.manager, id, 'reject');
      for (const [who, action] of [
        [People.manager, 'approve'],
        [People.manager, 'send'],
        [People.user, 'submit'],
        [People.user, 'edit'],
      ] as const) {
        expect((await act(who, id, action)).status).toBe(409);
      }
      expect((await addLine(id)).status).toBe(409);
    });

    it('lets Control reject a document only while sent, never twice, never removable', async () => {
      const id = await sentToControl();
      const rejected = await t.as(People.control).post(`/settlements/${id}/lines/1/reject`);
      expect(rejected.status).toBe(200);
      expect(rejected.body.lines[0].status).toBe(1);
      expect(rejected.body.totals.expenses).toBe('0.00');
      expect((await t.as(People.control).post(`/settlements/${id}/lines/1/reject`)).status).toBe(
        409,
      );
      await act(People.control, id, 'observe', { text: 'Corregir' });
      await act(People.manager, id, 'return');
      expect((await t.as(People.user).delete(`/settlements/${id}/lines/1`)).status).toBe(409);
    });

    it('does not let the area manager or the requester reject a document', async () => {
      const id = await sentToControl();
      expect((await t.as(People.manager).post(`/settlements/${id}/lines/1/reject`)).status).toBe(
        403,
      );
      expect((await t.as(People.user).post(`/settlements/${id}/lines/1/reject`)).status).toBe(403);
      const early = await openSettlement();
      await addLine(early);
      expect((await t.as(People.control).post(`/settlements/${early}/lines/1/reject`)).status).toBe(
        404,
      );
    });
  });

  describe('permissions and scope', () => {
    it('answers 403 when the caller is not the actor', async () => {
      const id = await openSettlement();
      await addLine(id);
      await act(People.user, id, 'submit');
      expect((await act(People.user, id, 'approve')).status).toBe(403);
      expect((await act(People.control, id, 'approve')).status).toBe(404);
      expect((await act(People.treasury, id, 'approve')).status).toBe(404);
      expect((await act(People.manager, id, 'submit')).status).toBe(403);
      expect((await act(People.admin, id, 'approve')).status).toBe(403);
    });

    it('answers 409 when the status does not allow the action', async () => {
      const id = await openSettlement();
      await addLine(id);
      expect((await act(People.manager, id, 'approve')).status).toBe(404);
      await act(People.user, id, 'submit');
      expect((await act(People.user, id, 'submit')).status).toBe(409);
      expect((await act(People.manager, id, 'revert')).status).toBe(409);
      expect((await act(People.manager, id, 'send')).status).toBe(409);
      expect((await act(People.manager, id, 'return')).status).toBe(409);
    });

    it('hides settlements outside the caller scope with 404', async () => {
      const id = await openSettlement();
      expect((await t.as(People.control).get(`/settlements/${id}`)).status).toBe(404);
      expect((await t.as(People.manager).get(`/settlements/${id}`)).status).toBe(404);
      expect((await t.as(People.treasury).get(`/settlements/${id}`)).status).toBe(404);
      await addLine(id);
      await act(People.user, id, 'submit');
      expect((await t.as(People.manager).get(`/settlements/${id}`)).status).toBe(200);
      expect((await t.as(People.control).get(`/settlements/${id}`)).status).toBe(404);
      await act(People.manager, id, 'approve');
      expect((await t.as(People.control).get(`/settlements/${id}`)).status).toBe(200);
      const list = await t.as(People.control).get('/settlements');
      expect(list.body.map((s: { id: number }) => s.id)).toContain(id);
    });

    it('keeps one General user out of the settlements of another', async () => {
      const id = await openSettlement();
      await addLine(id);
      await t.as(People.user).upload(`/settlements/${id}/lines/1/receipt`, PNG, 'a.png');
      const other = t.as(People.otherUser);
      expect((await other.get(`/settlements/${id}`)).status).toBe(404);
      expect((await other.get(`/settlements/${id}/lines/1/receipt`)).status).toBe(404);
      expect((await addLine(id, {}, People.otherUser)).status).toBe(404);
      expect((await other.upload(`/settlements/${id}/lines/1/receipt`, PNG, 'b.png')).status).toBe(
        404,
      );
      expect((await other.delete(`/settlements/${id}/lines/1`)).status).toBe(404);
      expect((await other.post(`/settlements/${id}/submit`)).status).toBe(404);
      const list = await other.get('/settlements');
      expect(list.body.map((s: { id: number }) => s.id)).not.toContain(id);
      expect((await detail(id)).lines).toHaveLength(1);
    });

    it('shows each person only what waits for their action in the inbox', async () => {
      const id = await openSettlement();
      const ids = async (who: string) =>
        (await t.as(who).get('/settlements?inbox=true')).body.map(
          (s: { id: number }) => s.id,
        ) as number[];
      expect(await ids(People.user)).toContain(id);
      expect(await ids(People.manager)).not.toContain(id);
      await addLine(id);
      await act(People.user, id, 'submit');
      expect(await ids(People.manager)).toContain(id);
      expect(await ids(People.user)).not.toContain(id);
      await act(People.manager, id, 'approve');
      await act(People.manager, id, 'send');
      expect(await ids(People.control)).toContain(id);
      expect(await ids(People.manager)).not.toContain(id);
    });

    it('marks overdue settlements still with the requester without blocking them', async () => {
      const id = await openSettlement();
      const row = await t.prisma.settlement.findUniqueOrThrow({ where: { id } });
      await t.prisma.fundsRequest.update({
        where: { id: row.requestId },
        data: { maxSettlementDate: new Date('2026-12-01T00:00:00.000Z') },
      });
      const overdue = await t.as(People.user).get(`/settlements/${id}`);
      expect(overdue.body.overdue).toBe(true);
      expect((await addLine(id)).status).toBe(201);
      await act(People.user, id, 'submit');
      expect((await t.as(People.user).get(`/settlements/${id}`)).body.overdue).toBe(false);
    });
  });

  describe('receipts', () => {
    it('stores the receipt in a private path and allows replacing it', async () => {
      const id = await openSettlement();
      await addLine(id);
      const first = await t
        .as(People.user)
        .upload(`/settlements/${id}/lines/1/receipt`, PNG, 'ticket.png');
      expect(first.status).toBe(201);
      expect(first.body.lines[0].hasReceipt).toBe(true);
      const row = await t.prisma.settlementLine.findUniqueOrThrow({
        where: { settlementId_lineNumber: { settlementId: id, lineNumber: 1 } },
      });
      expect(row.receiptPath).toMatch(new RegExp(`^liquidaciones/${id}/1-[0-9a-f-]{36}\\.png$`));
      expect(t.storage.files.has(row.receiptPath ?? '')).toBe(true);
      const pdf = Buffer.from('%PDF-1.7 content');
      await t.as(People.user).upload(`/settlements/${id}/lines/1/receipt`, pdf, 'factura.pdf');
      expect(t.storage.files.has(row.receiptPath ?? '')).toBe(false);
    });

    it('rejects a file that is too big or not a PDF, JPG or PNG', async () => {
      const id = await openSettlement();
      await addLine(id);
      const path = `/settlements/${id}/lines/1/receipt`;
      const big = Buffer.concat([PNG, Buffer.alloc(RECEIPT_MAX_BYTES)]);
      expect((await t.as(People.user).upload(path, big, 'big.png')).status).toBe(413);
      const fake = Buffer.from('MZ this is an executable');
      expect((await t.as(People.user).upload(path, fake, 'virus.pdf')).status).toBe(422);
      expect((await t.as(People.user).post(path)).status).toBe(422);
      expect((await detail(id)).lines[0].hasReceipt).toBe(false);
    });

    it('lets only the requester upload and only while documents can change', async () => {
      const id = await openSettlement();
      await addLine(id);
      const path = `/settlements/${id}/lines/1/receipt`;
      expect((await t.as(People.manager).upload(path, PNG, 'a.png')).status).toBe(403);
      await act(People.user, id, 'submit');
      expect((await t.as(People.user).upload(path, PNG, 'a.png')).status).toBe(409);
    });

    it('removes the receipt from storage when the document is deleted', async () => {
      const id = await openSettlement();
      await addLine(id);
      await t.as(People.user).upload(`/settlements/${id}/lines/1/receipt`, PNG, 'a.png');
      expect(t.storage.files.size).toBeGreaterThan(0);
      const before = t.storage.files.size;
      await t.as(People.user).delete(`/settlements/${id}/lines/1`);
      expect(t.storage.files.size).toBe(before - 1);
    });

    it('gives a signed link to people in scope and 404 to everyone else', async () => {
      const id = await openSettlement();
      await addLine(id);
      await t.as(People.user).upload(`/settlements/${id}/lines/1/receipt`, PNG, 'a.png');
      const link = await t.as(People.user).get(`/settlements/${id}/lines/1/receipt`);
      expect(link.status).toBe(200);
      expect(link.body.url).toContain('https://storage.test/sign/liquidaciones/');
      expect((await t.as(People.control).get(`/settlements/${id}/lines/1/receipt`)).status).toBe(
        404,
      );
      expect((await t.as(People.manager).get(`/settlements/${id}/lines/1/receipt`)).status).toBe(
        404,
      );
      expect((await t.as(People.treasury).get(`/settlements/${id}/lines/1/receipt`)).status).toBe(
        404,
      );
      await addLine(id);
      expect((await t.as(People.user).get(`/settlements/${id}/lines/2/receipt`)).status).toBe(404);
      await act(People.user, id, 'submit');
      expect((await t.as(People.manager).get(`/settlements/${id}/lines/1/receipt`)).status).toBe(
        200,
      );
    });
  });
});
