import {
  fireEvent,
  getAllByText,
  getByLabelText,
  getByRole,
  getByText,
  queryByRole,
  queryByText,
} from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { es } from '../../i18n/es';
import { accept } from '../../test/dialog';
import {
  createRecordingApi,
  requestSummaryFixture,
  settle,
  settlementDetailFixture,
  settlementLineFixture,
  settlementOptionsFixture,
  settlementSummaryFixture,
} from '../../test/fakes';
import { settlementDetailView } from './detail';
import { inboxView } from './inbox';
import { settlementListView } from './list';

let container: HTMLElement;
const context = (params: Record<string, string> = {}) => ({
  path: '/',
  params,
  navigate: () => {},
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

describe('settlement list', () => {
  it('links to the detail and marks overdue settlements', async () => {
    const { api } = createRecordingApi(() => ({
      status: 200,
      body: [settlementSummaryFixture({ overdue: true })],
    }));
    settlementListView(api)(container, context());
    await settle();
    expect(getByRole(container, 'link', { name: '#12' }).getAttribute('href')).toBe(
      '/liquidaciones/12',
    );
    expect(getByText(container, es.settlementStatus[0])).toBeTruthy();
    expect(getByText(container, es.settlements.overdue)).toBeTruthy();
  });

  it('renders titles as text, never as markup', async () => {
    const { api } = createRecordingApi(() => ({
      status: 200,
      body: [settlementSummaryFixture({ requestTitle: '<img src=x onerror=alert(1)>' })],
    }));
    settlementListView(api)(container, context());
    await settle();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('inbox', () => {
  it('leaves settlements out of the inbox when they never concern the person', async () => {
    const { api, calls } = createRecordingApi(() => ({ status: 200, body: [] }));
    inboxView(api, () => false)(container, context());
    await settle();
    expect(calls.map((c) => c.path)).toEqual(['/requests?inbox=true']);
    expect(container.textContent).not.toContain(es.settlements.title);
  });

  it('shows requests and settlements waiting for the person', async () => {
    const { api, calls } = createRecordingApi((call) =>
      call.path.startsWith('/requests')
        ? { status: 200, body: [requestSummaryFixture()] }
        : { status: 200, body: [settlementSummaryFixture()] },
    );
    inboxView(api)(container, context());
    await settle();
    expect(calls.map((c) => c.path).sort()).toEqual([
      '/requests?inbox=true',
      '/settlements?inbox=true',
    ]);
    expect(getByRole(container, 'link', { name: '#7' })).toBeTruthy();
    expect(getByRole(container, 'link', { name: '#12' })).toBeTruthy();
  });

  it('shows the empty messages of both sections', async () => {
    const { api } = createRecordingApi(() => ({ status: 200, body: [] }));
    inboxView(api)(container, context());
    await settle();
    expect(getByText(container, es.requests.inboxEmpty)).toBeTruthy();
    expect(getByText(container, es.settlements.inboxEmpty)).toBeTruthy();
  });
});

describe('settlement detail', () => {
  const open = async (
    detail: object,
    extra?: (call: {
      method: string;
      path: string;
    }) => { status: number; body?: unknown } | undefined,
  ) => {
    const recorder = createRecordingApi((call) => {
      const custom = extra?.(call);
      if (custom) return custom;
      if (call.path === '/settlements/options') {
        return { status: 200, body: settlementOptionsFixture() };
      }
      return { status: 200, body: detail };
    });
    settlementDetailView(recorder.api)(container, context({ id: '12' }));
    await settle();
    return recorder;
  };

  it('shows documents, receipt state and provisional totals', async () => {
    await open(
      settlementDetailFixture({
        lines: [settlementLineFixture(), settlementLineFixture({ lineNumber: 2, status: 1 })],
        totals: {
          expenses: '121.00',
          refunds: '0.00',
          requestAmount: '300.00',
          difference: '-179.00',
        },
      }),
    );
    expect(getByText(container, es.settlements.totalsTitle)).toBeTruthy();
    expect(container.textContent).toContain('-179,00');
    expect(getByText(container, es.settlements.line.rejected)).toBeTruthy();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('marks a document dated outside the spending window without hiding it', async () => {
    await open(
      settlementDetailFixture({
        lines: [
          settlementLineFixture(),
          settlementLineFixture({ lineNumber: 2, outsideWindow: true }),
        ],
      }),
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(getAllByText(container, es.settlements.line.outsideWindow)).toHaveLength(1);
  });

  it('warns about an overdue settlement', async () => {
    await open(settlementDetailFixture({ overdue: true }));
    expect(getByRole(container, 'status').textContent).toBe(es.settlements.overdueNotice);
  });

  it('shows who made the observation on an observed settlement', async () => {
    await open(settlementDetailFixture({ status: 3, observationOrigin: 'CONTROL' }));
    expect(getByText(container, es.settlements.originCONTROL)).toBeTruthy();
  });

  it('offers only the actions the API allows and posts the chosen one', async () => {
    const { calls } = await open(
      settlementDetailFixture({ status: 5, allowedActions: ['approve', 'observe', 'reject'] }),
      (call) =>
        call.method === 'POST' ? { status: 200, body: settlementDetailFixture() } : undefined,
    );
    expect(queryByRole(container, 'button', { name: es.actions.submit })).toBeNull();
    fireEvent.click(getByRole(container, 'button', { name: es.actions.approve }));
    await settle();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/settlements/12/approve')).toBe(
      true,
    );
  });

  it.each(['return', 'revert'] as const)(
    'goes back to the list after %s, which leaves the manager without access',
    async (action) => {
      const navigate = vi.fn();
      const { api } = createRecordingApi(() => ({
        status: 200,
        body: settlementDetailFixture({ allowedActions: [action], canEditLines: false }),
      }));
      settlementDetailView(api)(container, { ...context({ id: '12' }), navigate });
      await settle();
      fireEvent.click(getByRole(container, 'button', { name: es.actions[action] }));
      await settle();
      expect(navigate).toHaveBeenCalledWith('/liquidaciones');
    },
  );

  it('requires the observation text before observing', async () => {
    const { calls } = await open(
      settlementDetailFixture({ status: 5, allowedActions: ['approve', 'observe', 'reject'] }),
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.observe }));
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.sendObservation }));
    expect(getByRole(container, 'alert').textContent).toBe(es.errors.rules.observationRequired);
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.input(getByLabelText(container, es.settlements.observationText), {
      target: { value: 'Falta un ticket' },
    });
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.sendObservation }));
    await settle();
    const post = calls.find((c) => c.method === 'POST');
    expect(post).toMatchObject({
      path: '/settlements/12/observe',
      body: { text: 'Falta un ticket' },
    });
  });

  it('shows an action error in Spanish when the API refuses', async () => {
    const balanced = settlementDetailFixture({
      allowedActions: ['submit'],
      closing: { result: 'BALANCED', amount: '0.00', limit: '0.00' },
    });
    await open(balanced, (call) =>
      call.method === 'POST'
        ? {
            status: 422,
            body: {
              statusCode: 422,
              error: 'x',
              message: 'Add at least one document before submitting',
            },
          }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.submit }));
    await settle();
    expect(getByRole(container, 'alert').textContent).toContain(es.errors.rules.noDocuments);
  });

  it('hides the document form and the remove buttons when documents cannot change', async () => {
    const { calls } = await open(settlementDetailFixture({ lines: [settlementLineFixture()] }));
    expect(queryByText(container, es.settlements.line.addTitle)).toBeNull();
    expect(queryByRole(container, 'button', { name: es.settlements.line.remove })).toBeNull();
    expect(calls.some((c) => c.path === '/settlements/options')).toBe(false);
  });

  it('lets the requester remove a document while editing', async () => {
    const { calls } = await open(
      settlementDetailFixture({ canEditLines: true, lines: [settlementLineFixture()] }),
      (call) =>
        call.method === 'DELETE' ? { status: 200, body: settlementDetailFixture() } : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.line.remove }));
    await accept();
    await settle();
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/settlements/12/lines/1')).toBe(
      true,
    );
  });

  it('offers to reject a document only to Control while the settlement is sent', async () => {
    const sent = settlementDetailFixture({
      status: 6,
      allowedActions: ['observe', 'reject'],
      lines: [settlementLineFixture()],
    });
    const { calls } = await open(sent, (call) =>
      call.method === 'POST' ? { status: 200, body: sent } : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.line.reject }));
    await accept();
    await settle();
    expect(calls.some((c) => c.path === '/settlements/12/lines/1/reject')).toBe(true);

    container.replaceChildren();
    await open(settlementDetailFixture({ status: 6, lines: [settlementLineFixture()] }));
    expect(queryByRole(container, 'button', { name: es.settlements.line.reject })).toBeNull();
  });

  it('asks for a receipt link and opens it in a new tab', async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null);
    const { calls } = await open(
      settlementDetailFixture({
        lines: [settlementLineFixture({ hasReceipt: true })],
      }),
      (call) =>
        call.path.endsWith('/receipt')
          ? { status: 200, body: { url: 'https://storage.test/sign/x?token=1' } }
          : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.line.viewReceipt }));
    await settle();
    expect(calls.some((c) => c.path === '/settlements/12/lines/1/receipt')).toBe(true);
    expect(opened).toHaveBeenCalledWith(
      'https://storage.test/sign/x?token=1',
      '_blank',
      'noopener,noreferrer',
    );
    opened.mockRestore();
  });

  describe('document form', () => {
    const openEditable = () =>
      open(settlementDetailFixture({ canEditLines: true, allowedActions: ['submit'] }), (call) =>
        call.method === 'POST' && call.path.endsWith('/lines')
          ? { status: 201, body: settlementDetailFixture({ canEditLines: true }) }
          : undefined,
      );

    it('does not send an invalid document', async () => {
      const { calls } = await openEditable();
      fireEvent.click(getByRole(container, 'button', { name: es.settlements.line.add }));
      expect(getByText(container, es.settlements.line.invalid)).toBeTruthy();
      expect(calls.some((c) => c.method === 'POST')).toBe(false);
    });

    it('sends the document with the chosen type, amounts and expense type', async () => {
      const { calls } = await openEditable();
      fireEvent.change(getByLabelText(container, es.settlements.line.type), {
        target: { value: '1' },
      });
      fireEvent.input(getByLabelText(container, es.settlements.line.documentNumber), {
        target: { value: ' F-123 ' },
      });
      fireEvent.input(getByLabelText(container, es.settlements.line.date), {
        target: { value: '2026-12-08' },
      });
      fireEvent.input(getByLabelText(container, es.settlements.line.total), {
        target: { value: '121.00' },
      });
      fireEvent.input(getByLabelText(container, es.settlements.line.vat), {
        target: { value: '21.00' },
      });
      fireEvent.change(getByLabelText(container, es.settlements.line.expenseType), {
        target: { value: '1' },
      });
      fireEvent.click(getByRole(container, 'button', { name: es.settlements.line.add }));
      await settle();
      const post = calls.find((c) => c.method === 'POST');
      expect(post).toMatchObject({
        path: '/settlements/12/lines',
        body: {
          documentTypeId: 1,
          documentNumber: 'F-123',
          documentDate: '2026-12-08',
          totalAmount: '121.00',
          vatAmount: '21.00',
          expenseTypeId: 1,
        },
      });
    });

    it('locks VAT at zero for types without VAT and hides the expense type for refunds', async () => {
      await openEditable();
      const type = getByLabelText(container, es.settlements.line.type);
      const vat = getByLabelText(container, es.settlements.line.vat) as HTMLInputElement;
      const expenseRow = getByLabelText(container, es.settlements.line.expenseType).parentElement;
      fireEvent.change(type, { target: { value: '2' } });
      expect(vat.disabled).toBe(true);
      expect(vat.value).toBe('0');
      expect(expenseRow?.classList.contains('hidden')).toBe(false);
      fireEvent.change(type, { target: { value: '3' } });
      expect(expenseRow?.classList.contains('hidden')).toBe(true);
      fireEvent.change(type, { target: { value: '1' } });
      expect(vat.disabled).toBe(false);
    });
  });
});

describe('settlement of someone else', () => {
  it('explains that it is not accessible, without offering a retry', async () => {
    const { api } = createRecordingApi(() => ({ status: 404, body: null }));
    settlementDetailView(api)(container, context({ id: '999' }));
    await settle();
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(es.common.notAccessible);
    expect(container.querySelector('button')).toBeNull();
  });
});

describe('submit button', () => {
  const open = async (result: string) => {
    const detail = settlementDetailFixture({
      allowedActions: ['submit'],
      closing: { result, amount: '0.00', limit: '0.00' },
    });
    const { api } = createRecordingApi(() => ({ status: 200, body: detail }));
    settlementDetailView(api)(container, context({ id: '12' }));
    await settle();
    return getByRole(container, 'button', { name: es.actions.submit }) as HTMLButtonElement;
  };

  it('is disabled with the reason while the documents do not match the request', async () => {
    expect((await open('OUT_OF_LIMIT')).disabled).toBe(true);
    expect(container.textContent).toContain(es.settlements.submitBlocked);
  });

  it('is enabled when they match', async () => {
    expect((await open('BALANCED')).disabled).toBe(false);
    expect(container.textContent).not.toContain(es.settlements.submitBlocked);
  });
});

describe('closing panel', () => {
  const sent = (overrides: Record<string, unknown> = {}) =>
    settlementDetailFixture({
      status: 6,
      allowedActions: ['observe', 'reject', 'authorize'],
      lines: [
        settlementLineFixture({ lineNumber: 1, description: 'Taxi' }),
        settlementLineFixture({ lineNumber: 2, status: 1 }),
        settlementLineFixture({
          lineNumber: 3,
          isRefund: true,
          documentTypeName: 'Ingreso',
          expenseTypeId: null,
        }),
      ],
      totals: { expenses: '350.00', refunds: '0.00', requestAmount: '300.00', difference: '50.00' },
      closing: { result: 'REIMBURSEMENT', amount: '50.00', limit: '100.00' },
      assignmentLines: [
        { breakdownId: 1, lineId: 1, label: 'Gastos de viaje · Transporte', available: '5000.00' },
        { breakdownId: 1, lineId: 2, label: 'Gastos de viaje · Alojamiento', available: '10.00' },
      ],
      ...overrides,
    });

  const open = async (
    detail: object,
    extra?: (call: {
      method: string;
      path: string;
    }) => { status: number; body?: unknown } | undefined,
  ) => {
    const recorder = createRecordingApi((call) => extra?.(call) ?? { status: 200, body: detail });
    settlementDetailView(recorder.api)(container, context({ id: '12' }));
    await settle();
    return recorder;
  };

  it('shows how the settlement closes and offers a line only for active expenses', async () => {
    await open(sent());
    expect(getByText(container, es.settlements.closing.result.REIMBURSEMENT)).toBeTruthy();
    expect(getByRole(container, 'button', { name: es.settlements.closing.authorize })).toBeTruthy();
    expect(container.querySelectorAll('select[id^=assign-]')).toHaveLength(1);
    expect(getByLabelText(container, /#1 · Taxi/)).toBeTruthy();
  });

  it('authorizes with no assignments by default', async () => {
    const { calls } = await open(sent(), (call) =>
      call.method === 'POST'
        ? { status: 200, body: sent({ status: 2, allowedActions: [] }) }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.closing.authorize }));
    await accept();
    await settle();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/settlements/12/authorize',
      body: { assignments: [] },
    });
  });

  it('sends the budget line chosen for a document', async () => {
    const { calls } = await open(sent(), (call) =>
      call.method === 'POST'
        ? { status: 200, body: sent({ status: 2, allowedActions: [] }) }
        : undefined,
    );
    fireEvent.change(getByLabelText(container, /#1 · Taxi/), { target: { value: '1:2' } });
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.closing.authorize }));
    await accept();
    await settle();
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      assignments: [{ lineNumber: 1, breakdownId: 1, lineId: 2 }],
    });
  });

  it('disables authorizing when the difference is outside the limit', async () => {
    await open(sent({ closing: { result: 'OUT_OF_LIMIT', amount: '200.00', limit: '100.00' } }));
    const button = getByRole(container, 'button', {
      name: es.settlements.closing.authorize,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(getByText(container, es.settlements.closing.outOfLimitHelp)).toBeTruthy();
  });

  it('shows the balance error with the figures when the API refuses', async () => {
    await open(sent(), (call) =>
      call.method === 'POST'
        ? {
            status: 422,
            body: {
              statusCode: 422,
              error: 'x',
              message: 'Insufficient budget balance',
              details: { available: '10.00', requested: '350.00' },
            },
          }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.settlements.closing.authorize }));
    await accept();
    await settle();
    expect(getByRole(container, 'alert').textContent).toContain(es.errors.insufficientBudget);
    expect(getByRole(container, 'alert').textContent).toContain('10.00');
  });

  it('does not show the panel to people who cannot authorize', async () => {
    await open(sent({ allowedActions: [] }));
    expect(queryByRole(container, 'button', { name: es.settlements.closing.authorize })).toBeNull();
  });

  it('shows the assigned lines and the entries once authorized', async () => {
    await open(
      sent({
        status: 2,
        allowedActions: [],
        lines: [
          settlementLineFixture({
            budget: { breakdownId: 1, lineId: 1, label: 'Gastos de viaje · Transporte' },
          }),
        ],
        entries: [
          { account: '4070', debit: '0.00', credit: '300.00' },
          { account: '6240', debit: '350.00', credit: '0.00' },
          { account: '4650', debit: '0.00', credit: '50.00' },
        ],
      }),
    );
    expect(getByText(container, es.settlements.closing.entriesTitle)).toBeTruthy();
    expect(getByText(container, '4650')).toBeTruthy();
    expect(getByText(container, es.settlements.closing.budget)).toBeTruthy();
    expect(container.textContent).toContain('Gastos de viaje · Transporte');
  });
});
