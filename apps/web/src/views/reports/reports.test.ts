import { fireEvent, getByLabelText, getByRole, getByText } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { es } from '../../i18n/es';
import {
  createRecordingApi,
  requestsReportFixture,
  settle,
  settlementsReportFixture,
} from '../../test/fakes';
import { reportsView } from './reports';

let container: HTMLElement;
const context = { path: '/', params: {}, navigate: () => {} };

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

const route = (call: { path: string }) => {
  if (call.path.startsWith('/reports/requests'))
    return { status: 200, body: requestsReportFixture() };
  if (call.path.startsWith('/reports/settlements')) {
    return { status: 200, body: settlementsReportFixture() };
  }
  return undefined;
};

describe('reports', () => {
  it('shows the totals tables', async () => {
    const { api, calls } = createRecordingApi(route);
    reportsView(api)(container, context);
    await settle();
    expect(calls.map((c) => c.path).sort()).toEqual(['/reports/requests', '/reports/settlements']);
    expect(container.textContent).toContain('Gastos de viaje · Transporte');
    expect(container.textContent).toContain('COMERCIAL');
    expect(container.textContent).toContain(es.settlementStatus[2]);
  });

  it('sends the date range as a query string when applied', async () => {
    const { api, calls } = createRecordingApi(route);
    reportsView(api)(container, context);
    await settle();
    calls.length = 0;
    fireEvent.input(getByLabelText(container, es.reports.from), {
      target: { value: '2026-12-01' },
    });
    fireEvent.input(getByLabelText(container, es.reports.to), { target: { value: '2026-12-31' } });
    fireEvent.click(getByRole(container, 'button', { name: es.reports.apply }));
    await settle();
    expect(calls.map((c) => c.path).sort()).toEqual([
      '/reports/requests?from=2026-12-01&to=2026-12-31',
      '/reports/settlements?from=2026-12-01&to=2026-12-31',
    ]);
  });

  it.each([
    [es.reports.thisMonth, '?from=2026-02-01&to=2026-02-28'],
    [es.reports.thisYear, '?from=2026-01-01&to=2026-12-31'],
    [es.reports.allTime, ''],
  ])('queries the "%s" period at once', async (name, query) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 1, 10) });
    const { api, calls } = createRecordingApi(route);
    reportsView(api)(container, context);
    await settle();
    calls.length = 0;
    fireEvent.click(getByRole(container, 'button', { name }));
    await settle();
    expect(calls.map((c) => c.path).sort()).toEqual([
      `/reports/requests${query}`,
      `/reports/settlements${query}`,
    ]);
    vi.useRealTimers();
  });

  it('does not query with an inverted range and says why', async () => {
    const { api, calls } = createRecordingApi(route);
    reportsView(api)(container, context);
    await settle();
    calls.length = 0;
    fireEvent.input(getByLabelText(container, es.reports.from), {
      target: { value: '2026-12-31' },
    });
    fireEvent.input(getByLabelText(container, es.reports.to), { target: { value: '2026-12-01' } });
    fireEvent.click(getByRole(container, 'button', { name: es.reports.apply }));
    await settle();
    expect(calls).toHaveLength(0);
    expect(getByRole(container, 'alert').textContent).toBe(es.reports.invalidRange);
  });

  it('shows the load error with a retry', async () => {
    const { api } = createRecordingApi(() => ({ status: 500, body: null }));
    reportsView(api)(container, context);
    await settle();
    expect(getByText(container, es.common.loadError)).toBeTruthy();
    expect(getByRole(container, 'button', { name: es.common.retry })).toBeTruthy();
  });
});
