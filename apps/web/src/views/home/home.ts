import {
  dashboardSchema,
  type MeResponse,
  type RequestSummary,
  Role,
  requestListSchema,
  requestsReportSchema,
  type SettlementSummary,
  settlementListSchema,
  settlementsReportSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { dashboardCards } from '../../components/dashboard-cards';
import { type IconName, icon } from '../../components/icons';
import { preloadMotion } from '../../components/motion';
import { renderTable } from '../../components/table';
import { buttonClass, cardClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View, ViewCleanup } from '../../router/router';
import { requestColumns } from '../requests/list';
import { settlementColumns } from '../settlements/list';
import { buildCharts } from './charts';

const h = es.home;

/** Roles with a queue of other people's items to decide on. */
const APPROVERS: Role[] = [Role.AreaManager, Role.Control, Role.Treasury];
const SUPERVISORS: Role[] = [...APPROVERS, Role.Admin];

const SHORTCUTS: { path: string; label: string; symbol: IconName }[] = [
  { path: '/admin/usuarios', label: es.admin.users, symbol: 'users' },
  { path: '/admin/departamentos', label: es.admin.departments, symbol: 'department' },
  { path: '/admin/presupuestos', label: es.admin.budgets, symbol: 'wallet' },
  { path: '/admin/catalogos', label: es.catalogs.title, symbol: 'tags' },
  { path: '/admin/parametros', label: es.parameters.title, symbol: 'settings' },
];

interface Pending {
  requests: RequestSummary[];
  settlements: SettlementSummary[];
}

/**
 * What waits for the person: the API's inbox for approvers; for a requester, their own
 * observed requests and the settlements they still have to submit.
 */
async function loadPending(api: ApiClient, me: MeResponse): Promise<Pending> {
  const approver = me.roles.some((role) => APPROVERS.includes(role));
  if (approver) {
    const [requests, settlements] = await Promise.all([
      api.get('/requests?inbox=true', requestListSchema),
      api.get('/settlements?inbox=true', settlementListSchema),
    ]);
    return { requests, settlements };
  }
  if (!me.roles.includes(Role.General)) return { requests: [], settlements: [] };
  const [requests, settlements] = await Promise.all([
    api.get('/requests', requestListSchema),
    api.get('/settlements', settlementListSchema),
  ]);
  return {
    requests: requests.filter((r) => r.requester.id === me.id && r.status === 3),
    settlements: settlements.filter(
      (s) => s.requester.id === me.id && (s.status === 0 || s.status === 3),
    ),
  };
}

function section(title: string, children: Node[]): HTMLElement {
  return el('section', { class: 'space-y-3' }, [
    el('h2', { class: 'text-lg font-semibold', text: title }),
    ...children,
  ]);
}

function pendingBlock({ requests, settlements }: Pending): Node[] {
  if (requests.length === 0 && settlements.length === 0) {
    return [
      el('p', { class: `${cardClass} flex items-center gap-2 text-muted` }, [
        icon('success', 'size-5 shrink-0 text-success'),
        h.nothingPending,
      ]),
    ];
  }
  return [
    ...(requests.length > 0
      ? [
          el('h3', { class: 'font-medium', text: es.settlements.requestsSection }),
          renderTable(requestColumns, requests, es.requests.inboxEmpty),
        ]
      : []),
    ...(settlements.length > 0
      ? [
          el('h3', { class: 'font-medium', text: es.settlements.title }),
          renderTable(settlementColumns, settlements, es.settlements.inboxEmpty),
        ]
      : []),
  ];
}

function greeting(me: MeResponse): HTMLElement {
  return el('header', { class: 'rounded-2xl bg-nav p-6 text-white shadow-sm' }, [
    el('h1', { class: 'text-2xl font-semibold', text: `${h.welcome}, ${me.fullName ?? me.email}` }),
    el('p', { class: 'text-nav-fg', text: `${h.department}: ${me.department?.name ?? '—'}` }),
    el('h2', { class: 'sr-only', text: h.yourRoles }),
    el(
      'ul',
      { class: 'mt-3 flex flex-wrap gap-2' },
      me.roles.map((role) =>
        el('li', { class: 'rounded-full bg-white/15 px-3 py-1 text-sm', text: es.roles[role] }),
      ),
    ),
  ]);
}

function quickActions(me: MeResponse): HTMLElement[] {
  if (!me.roles.includes(Role.General)) return [];
  return [
    el('div', {}, [
      el('a', { class: buttonClass(), attrs: { href: '/solicitudes/nueva' } }, [
        icon('add'),
        es.requests.newButton,
      ]),
    ]),
  ];
}

function shortcuts(): HTMLElement {
  return section(es.nav.admin, [
    el(
      'div',
      { class: 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5' },
      SHORTCUTS.map(({ path, label, symbol }) =>
        el(
          'a',
          {
            class: `${cardClass} flex flex-col items-center gap-2 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:border-accent`,
            attrs: { href: path },
          },
          [icon(symbol, 'size-6 text-accent'), label],
        ),
      ),
    ),
  ]);
}

/**
 * Landing page: who the person is, what waits for them, the dashboard of decision 0016 and,
 * for those who supervise others, charts. The API limits every figure to their scope.
 */
export function homeView(api: ApiClient, getMe: () => MeResponse | null): View {
  return (container) => {
    const me = getMe();
    if (!me) return undefined;
    preloadMotion();
    const supervisor = me.roles.some((role) => SUPERVISORS.includes(role));
    const pending = el('div', { class: 'space-y-3' });
    const summary = el('div');
    const charts = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-6xl space-y-6 p-4 md:p-6' }, [
        greeting(me),
        ...quickActions(me),
        section(h.pendingTitle, [pending]),
        section(es.reports.dashboardTitle, [summary]),
        ...(supervisor ? [section(h.charts.title, [charts])] : []),
        ...(me.roles.includes(Role.Admin) ? [shortcuts()] : []),
      ]),
    );

    let destroyCharts: (() => void) | undefined;
    const stops: ViewCleanup[] = [
      loadInto(
        pending,
        () => loadPending(api, me),
        (target, data) => target.append(...pendingBlock(data)),
      ),
      loadInto(
        summary,
        () => api.get('/reports/dashboard', dashboardSchema),
        (target, data) => target.append(dashboardCards(data)),
      ),
    ];
    if (supervisor) {
      stops.push(
        loadInto(
          charts,
          () =>
            Promise.all([
              api.get('/reports/requests', requestsReportSchema),
              api.get('/reports/settlements', settlementsReportSchema),
            ]),
          (target, [requests, settlements]) => {
            const built = buildCharts(requests, settlements);
            destroyCharts = built.destroy;
            target.append(built.element);
          },
        ),
      );
    }
    return () => {
      destroyCharts?.();
      for (const stop of stops) stop();
    };
  };
}
