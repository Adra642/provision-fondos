import { Role } from '@provision/shared';
import { getByRole, getByText, queryByRole, queryByText } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import {
  createRecordingApi,
  dashboardFixture,
  meFixture,
  requestSummaryFixture,
  requestsReportFixture,
  settle,
  settlementSummaryFixture,
  settlementsReportFixture,
} from '../../test/fakes';
import { homeView } from './home';

let container: HTMLElement;
const context = { path: '/', params: {}, navigate: () => {} };

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

const requester = requestSummaryFixture().requester;

const route = (call: { path: string }, overrides: Record<string, unknown> = {}) => {
  const bodies: Record<string, unknown> = {
    '/reports/dashboard': dashboardFixture(),
    '/reports/requests': requestsReportFixture(),
    '/reports/settlements': settlementsReportFixture(),
    '/requests?inbox=true': [requestSummaryFixture({ title: 'En bandeja' })],
    '/settlements?inbox=true': [],
    '/requests': [
      requestSummaryFixture({ id: 1, title: 'Observada mía', status: 3 }),
      requestSummaryFixture({ id: 2, title: 'Aprobada mía', status: 1 }),
    ],
    '/settlements': [settlementSummaryFixture({ status: 2 })],
  };
  Object.assign(bodies, overrides);
  return call.path in bodies ? { status: 200, body: bodies[call.path] } : undefined;
};

async function open(roles: Role[], overrides: Record<string, unknown> = {}) {
  const { api, calls } = createRecordingApi((call) => route(call, overrides));
  homeView(api, () => meFixture({ id: requester.id, roles }))(container, context);
  await settle();
  return calls.map((c) => c.path).sort();
}

describe('home', () => {
  it('gives a requester their own items to act on, without charts or shortcuts', async () => {
    const paths = await open([Role.General]);
    expect(paths).toEqual(['/reports/dashboard', '/requests', '/settlements']);
    expect(getByText(container, 'Observada mía')).toBeTruthy();
    expect(queryByText(container, 'Aprobada mía')).toBeNull();
    expect(getByText(container, es.reports.executed)).toBeTruthy();
    expect(getByRole(container, 'link', { name: es.requests.newButton })).toBeTruthy();
    expect(queryByText(container, es.home.charts.title)).toBeNull();
    expect(queryByRole(container, 'link', { name: es.admin.users })).toBeNull();
  });

  it('gives an approver the inbox and charts with a table equivalent', async () => {
    const paths = await open([Role.AreaManager]);
    expect(paths).toEqual([
      '/reports/dashboard',
      '/reports/requests',
      '/reports/settlements',
      '/requests?inbox=true',
      '/settlements?inbox=true',
    ]);
    expect(getByText(container, 'En bandeja')).toBeTruthy();
    expect(getByRole(container, 'heading', { name: es.home.charts.requestsByStatus })).toBeTruthy();
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
    expect(queryByRole(container, 'link', { name: es.requests.newButton })).toBeNull();
  });

  it('leaves the charts section out when there is nothing to draw', async () => {
    const empty = {
      total: { count: 0, amount: '0.00' },
      byStatus: [],
      byDepartment: [],
      byLine: [],
    };
    await open([Role.AreaManager], {
      '/reports/requests': empty,
      '/reports/settlements': { ...settlementsReportFixture(), ...empty },
    });
    expect(queryByRole(container, 'heading', { name: es.home.charts.title })).toBeNull();
  });

  it('gives an administrator charts and shortcuts to administration', async () => {
    const paths = await open([Role.Admin]);
    expect(paths).toEqual(['/reports/dashboard', '/reports/requests', '/reports/settlements']);
    expect(getByRole(container, 'link', { name: es.admin.users })).toBeTruthy();
    expect(getByText(container, es.home.nothingPending)).toBeTruthy();
  });
});
