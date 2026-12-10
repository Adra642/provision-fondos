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
import { adminLinks } from '../../components/admin-links';
import { loadInto } from '../../components/async';
import { dashboardCards } from '../../components/dashboard-cards';
import { departmentColor } from '../../components/department-color';
import { icon } from '../../components/icons';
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
      me.hasSettlements ? api.get('/settlements?inbox=true', settlementListSchema) : [],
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
  const color = departmentColor(me.department?.id);
  return el('header', { class: `rounded-2xl ${color} p-6 text-white shadow-sm` }, [
    el('h1', { class: 'text-2xl font-semibold', text: `${h.welcome}, ${me.fullName ?? me.email}` }),
    el('p', { class: 'text-white/80', text: `${h.department}: ${me.department?.name ?? '—'}` }),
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
    // Shown only once there is something to draw, or an error to retry.
    const chartSection = section(h.charts.title, [charts]);
    chartSection.hidden = true;
    container.append(
      el('main', { class: 'mx-auto max-w-6xl space-y-6 p-4 md:p-6' }, [
        greeting(me),
        ...quickActions(me),
        section(h.pendingTitle, [pending]),
        section(es.reports.dashboardTitle, [summary]),
        ...(supervisor ? [chartSection] : []),
        ...(me.roles.includes(Role.Admin) ? [section(es.nav.admin, [adminLinks()])] : []),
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
        (target, data) => target.append(dashboardCards(data, me.hasSettlements)),
      ),
    ];
    if (supervisor) {
      stops.push(
        loadInto(
          charts,
          () =>
            Promise.all([
              api.get('/reports/requests', requestsReportSchema),
              me.hasSettlements ? api.get('/reports/settlements', settlementsReportSchema) : null,
            ]).catch((failure: unknown) => {
              chartSection.hidden = false;
              throw failure;
            }),
          (target, [requests, settlements]) => {
            const built = buildCharts(requests, settlements);
            destroyCharts = built.destroy;
            chartSection.hidden = built.element.childElementCount === 0;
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
