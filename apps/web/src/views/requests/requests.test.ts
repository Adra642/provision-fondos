import { fireEvent, getByLabelText, getByRole, getByText, queryByText } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { accept } from '../../test/dialog';
import {
  createRecordingApi,
  requestDetailFixture,
  requestSummaryFixture,
  settle,
} from '../../test/fakes';
import { requestDetailView } from './detail';
import { requestFormView } from './form';
import { requestListView } from './list';

let container: HTMLElement;
const navigated: string[] = [];
const context = (params: Record<string, string> = {}) => ({
  path: '/',
  params,
  navigate: (path: string) => {
    navigated.push(path);
  },
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
  navigated.length = 0;
});

describe('request list', () => {
  it('shows the rows with links to the detail and the create button for General users', async () => {
    const { api } = createRecordingApi(() => ({ status: 200, body: [requestSummaryFixture()] }));
    requestListView(api, { inbox: false, canCreate: () => true })(container, context());
    await settle();
    expect(getByRole(container, 'link', { name: '#7' }).getAttribute('href')).toBe(
      '/solicitudes/7',
    );
    expect(getByText(container, es.requestStatus[0])).toBeTruthy();
    expect(getByRole(container, 'link', { name: es.requests.newButton })).toBeTruthy();
  });

  it('hides the create button from people who cannot create and uses the inbox endpoint', async () => {
    const { api, calls } = createRecordingApi(() => ({ status: 200, body: [] }));
    requestListView(api, { inbox: true, canCreate: () => false })(container, context());
    await settle();
    expect(calls[0]?.path).toBe('/requests?inbox=true');
    expect(queryByText(container, es.requests.newButton)).toBeNull();
    expect(getByText(container, es.requests.inboxEmpty)).toBeTruthy();
  });

  it('shows an error with a retry when loading fails', async () => {
    let fail = true;
    const { api } = createRecordingApi(() =>
      fail ? { status: 500, body: null } : { status: 200, body: [] },
    );
    requestListView(api, { inbox: false, canCreate: () => false })(container, context());
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.common.loadError);
    fail = false;
    fireEvent.click(getByRole(container, 'button', { name: es.common.retry }));
    await settle();
    expect(getByText(container, es.requests.empty)).toBeTruthy();
  });

  it('explains a record the person cannot see, without offering a retry', async () => {
    const { api } = createRecordingApi(() => ({ status: 404, body: null }));
    requestDetailView(api)(container, context({ id: '999' }));
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.common.notAccessible);
    expect(queryByText(container, es.common.retry)).toBeNull();
  });

  it('renders titles as text, never as markup', async () => {
    const { api } = createRecordingApi(() => ({
      status: 200,
      body: [requestSummaryFixture({ title: '<img src=x onerror=alert(1)>' })],
    }));
    requestListView(api, { inbox: false, canCreate: () => false })(container, context());
    await settle();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('request detail', () => {
  const open = async (
    detail: object,
    extra?: (call: {
      method: string;
      path: string;
    }) => { status: number; body?: unknown } | undefined,
  ) => {
    const recorder = createRecordingApi((call) => extra?.(call) ?? { status: 200, body: detail });
    requestDetailView(recorder.api)(container, context({ id: '7' }));
    await settle();
    return recorder;
  };

  it('offers only the actions the API allows', async () => {
    await open(requestDetailFixture({ allowedActions: ['approve', 'observe', 'reject'] }));
    expect(getByRole(container, 'button', { name: es.actions.approve })).toBeTruthy();
    expect(getByRole(container, 'button', { name: es.actions.observe })).toBeTruthy();
    expect(getByRole(container, 'button', { name: es.actions.reject })).toBeTruthy();
    expect(queryByText(container, es.actions.authorize)).toBeNull();
    expect(queryByText(container, es.actions.deliver)).toBeNull();
  });

  it('shows no actions on a final request', async () => {
    await open(requestDetailFixture({ status: 2 }));
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('posts the action and reloads the detail', async () => {
    const { calls } = await open(requestDetailFixture({ allowedActions: ['approve'] }), (call) =>
      call.method === 'POST'
        ? { status: 200, body: requestDetailFixture({ status: 1 }) }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.approve }));
    await settle();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /requests/7',
      'POST /requests/7/approve',
      'GET /requests/7',
    ]);
  });

  it('requires an observation text before sending it', async () => {
    const { calls } = await open(requestDetailFixture({ allowedActions: ['observe'] }), (call) =>
      call.method === 'POST'
        ? { status: 200, body: requestDetailFixture({ status: 3 }) }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.observe }));
    fireEvent.click(getByRole(container, 'button', { name: es.requests.sendObservation }));
    expect(getByRole(container, 'alert').textContent).toBe(es.errors.rules.observationRequired);
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
    fireEvent.input(getByLabelText(container, es.requests.observationText), {
      target: { value: 'Falta detalle' },
    });
    fireEvent.click(getByRole(container, 'button', { name: es.requests.sendObservation }));
    await settle();
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'Falta detalle' });
  });

  it('explains an insufficient budget with the balance', async () => {
    await open(requestDetailFixture({ status: 1, allowedActions: ['authorize'] }), (call) =>
      call.method === 'POST'
        ? {
            status: 422,
            body: {
              statusCode: 422,
              error: 'x',
              message: 'Insufficient budget balance',
              details: { available: '100.00', requested: '300.00' },
            },
          }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.authorize }));
    await accept();
    await settle();
    const text = getByRole(container, 'alert').textContent ?? '';
    expect(text).toContain(es.errors.insufficientBudget);
    expect(text).toContain('100.00');
    expect(text).toContain('300.00');
  });

  it('shows the conflict message when the state changed meanwhile', async () => {
    await open(requestDetailFixture({ allowedActions: ['approve'] }), (call) =>
      call.method === 'POST'
        ? { status: 409, body: { statusCode: 409, error: 'x', message: 'Cannot approve' } }
        : undefined,
    );
    fireEvent.click(getByRole(container, 'button', { name: es.actions.approve }));
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.errors.conflict);
  });

  it('links to the edit screen for the requester', async () => {
    await open(requestDetailFixture({ allowedActions: ['edit', 'cancel'] }));
    expect(getByRole(container, 'link', { name: es.actions.edit }).getAttribute('href')).toBe(
      '/solicitudes/7/editar',
    );
  });
});

describe('request form', () => {
  const options = {
    maxSpendDays: 30,
    lines: [{ breakdownId: 1, lineId: 1, label: 'Gastos de viaje · Transporte' }],
  };

  const open = async (mode: 'new' | 'edit', saved?: object) => {
    const recorder = createRecordingApi((call) => {
      if (call.path === '/requests/options') return { status: 200, body: options };
      if (call.method === 'GET') return { status: 200, body: requestDetailFixture() };
      return { status: 200, body: saved ?? requestDetailFixture({ id: 9 }) };
    });
    requestFormView(recorder.api, mode)(container, context({ id: '7' }));
    await settle();
    return recorder;
  };

  const fill = (values: Record<string, string>) => {
    for (const [label, value] of Object.entries(values)) {
      fireEvent.input(getByLabelText(container, label), { target: { value } });
    }
  };

  it('does not send an invalid request', async () => {
    const { calls } = await open('new');
    fill({ [es.requests.name]: 'Viaje', [es.requests.amount]: '10.5' });
    fireEvent.click(getByRole(container, 'button', { name: es.requests.submit }));
    expect(getByRole(container, 'alert').textContent).toBe(es.errors.invalid);
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('sends a valid request with numbers for ids and days, then opens the detail', async () => {
    const { calls } = await open('new');
    fill({
      [es.requests.name]: 'Viaje a cliente',
      [es.requests.description]: 'Visita',
      [es.requests.amount]: '300',
      [es.requests.line]: '1:1',
      [es.requests.neededDate]: '2026-12-20',
      [es.requests.spendDays]: '5',
    });
    fireEvent.click(getByRole(container, 'button', { name: es.requests.submit }));
    await settle();
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      title: 'Viaje a cliente',
      description: 'Visita',
      amount: '300',
      breakdownId: 1,
      lineId: 1,
      neededDate: '2026-12-20',
      spendDays: 5,
    });
    expect(navigated).toEqual(['/solicitudes/9']);
  });

  it('preloads the request when editing and sends a PUT', async () => {
    const { calls } = await open('edit', requestDetailFixture({ id: 7 }));
    expect((getByLabelText(container, es.requests.name) as HTMLInputElement).value).toBe(
      'Viaje a cliente',
    );
    expect((getByLabelText(container, es.requests.amount) as HTMLInputElement).value).toBe('300');
    fireEvent.click(getByRole(container, 'button', { name: es.requests.submit }));
    await settle();
    expect(calls.some((c) => c.method === 'PUT' && c.path === '/requests/7')).toBe(true);
  });

  it('shows the observation to answer while editing an observed request', async () => {
    const observed = requestDetailFixture({
      status: 3,
      observations: [
        {
          id: 1,
          author: 'Andrés',
          text: 'Detalla el destino',
          reply: null,
          at: '2026-12-07T10:00:00.000Z',
        },
      ],
    });
    const { api } = createRecordingApi((call) => ({
      status: 200,
      body: call.path === '/requests/options' ? options : observed,
    }));
    requestFormView(api, 'edit')(container, context({ id: '7' }));
    await settle();
    expect(getByText(container, es.requests.observationToAnswer)).toBeTruthy();
    expect(getByText(container, 'Detalla el destino')).toBeTruthy();
    expect(getByLabelText(container, es.requests.reply)).toBeTruthy();
  });

  it('shows the translated rule when the API answers 422', async () => {
    const recorder = createRecordingApi((call) => {
      if (call.path === '/requests/options') return { status: 200, body: options };
      return {
        status: 422,
        body: { statusCode: 422, error: 'x', message: 'Your department has no manager yet' },
      };
    });
    requestFormView(recorder.api, 'new')(container, context());
    await settle();
    fill({
      [es.requests.name]: 'V',
      [es.requests.description]: 'D',
      [es.requests.amount]: '1',
      [es.requests.line]: '1:1',
      [es.requests.neededDate]: '2026-12-20',
      [es.requests.spendDays]: '1',
    });
    fireEvent.click(getByRole(container, 'button', { name: es.requests.submit }));
    await settle();
    expect(getByRole(container, 'alert').textContent).toContain(es.errors.rules.noManager);
  });
});
