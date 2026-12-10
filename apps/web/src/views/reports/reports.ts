import {
  type Dashboard,
  dashboardSchema,
  type RequestsReport,
  requestsReportSchema,
  type SettlementsReport,
  settlementsReportSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { formatMoney, requestStatusLabel, settlementStatusLabel } from '../../components/format';
import { type Column, renderTable } from '../../components/table';
import { buttonClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

const r = es.reports;

function card(title: string, main: string, details: string[]): HTMLElement {
  return el('div', { class: 'rounded bg-surface p-4 shadow' }, [
    el('p', { class: 'text-sm text-muted', text: title }),
    el('p', { class: 'text-2xl font-semibold', text: main }),
    ...details.map((text) => el('p', { class: 'text-sm text-muted', text })),
  ]);
}

/** Cards of the dashboard (decision 0016). */
export function dashboardCards(data: Dashboard): HTMLElement {
  const pair = (requests: number, settlements: number) => [
    `${requests} ${r.requestsLabel}`,
    `${settlements} ${r.settlementsLabel}`,
  ];
  return el('div', { class: 'grid grid-cols-2 gap-3 md:grid-cols-4' }, [
    card(r.executed, String(data.executed.settlements), [
      `${r.settlementsLabel}: ${formatMoney(data.executed.amount)}`,
    ]),
    card(r.inProgress, String(data.inProgress.requests + data.inProgress.settlements), [
      ...pair(data.inProgress.requests, data.inProgress.settlements),
      formatMoney(data.inProgress.amount),
    ]),
    card(
      r.observed,
      String(data.observed.requests + data.observed.settlements),
      pair(data.observed.requests, data.observed.settlements),
    ),
    card(r.cancelled, String(data.cancelled.requests), [
      `${data.cancelled.requests} ${r.requestsLabel}`,
    ]),
    card(
      r.rejected,
      String(data.rejected.requests + data.rejected.settlements),
      pair(data.rejected.requests, data.rejected.settlements),
    ),
    card(r.reimbursements, String(data.reimbursements.count), [
      formatMoney(data.reimbursements.amount),
    ]),
    card(r.deductions, String(data.deductions.count), [formatMoney(data.deductions.amount)]),
  ]);
}

interface Counted {
  count: number;
  amount: string;
}
type StatusRow = Counted & { status: number };
type DepartmentRow = Counted & { name: string };
type LineRow = Counted & { label: string };

function amountColumns<T extends Counted>(): Column<T>[] {
  return [
    { header: r.count, cell: (row) => String(row.count) },
    { header: r.amount, cell: (row) => formatMoney(row.amount) },
  ];
}

function tables(
  title: string,
  report: RequestsReport | SettlementsReport,
  statusLabel: (status: number) => string,
): HTMLElement {
  return el('section', { class: 'space-y-3' }, [
    el('h2', {
      class: 'text-xl font-medium',
      text: `${title} · ${report.total.count} · ${formatMoney(report.total.amount)}`,
    }),
    el('h3', { class: 'font-medium', text: r.byStatus }),
    renderTable<StatusRow>(
      [{ header: r.status, cell: (row) => statusLabel(row.status) }, ...amountColumns<StatusRow>()],
      report.byStatus,
      r.empty,
    ),
    el('h3', { class: 'font-medium', text: r.byDepartment }),
    renderTable<DepartmentRow>(
      [{ header: r.department, cell: (row) => row.name }, ...amountColumns<DepartmentRow>()],
      report.byDepartment,
      r.empty,
    ),
    el('h3', { class: 'font-medium', text: r.byLine }),
    renderTable<LineRow>(
      [{ header: r.line, cell: (row) => row.label }, ...amountColumns<LineRow>()],
      report.byLine,
      r.empty,
    ),
  ]);
}

/**
 * Queries: dashboard cards plus the request and settlement totals, with an optional date
 * range. The API limits every figure to what the person may read.
 */
export function reportsView(api: ApiClient): View {
  return (container) => {
    const from = el('input', {
      class: 'rounded border px-2 py-1',
      attrs: { id: 'from', type: 'date' },
    });
    const to = el('input', {
      class: 'rounded border px-2 py-1',
      attrs: { id: 'to', type: 'date' },
    });
    const apply = el('button', {
      class: buttonClass({ variant: 'secondary' }),
      text: r.apply,
      attrs: { type: 'button' },
    });
    const error = errorBox();
    const body = el('div', { class: 'space-y-6' });
    const label = (text: string, id: string, input: HTMLElement) =>
      el('div', {}, [
        el('label', { class: 'block text-sm font-medium', text, attrs: { for: id } }),
        input,
      ]);
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: r.title }),
        el('div', { class: 'flex flex-wrap items-end gap-3' }, [
          label(r.from, 'from', from),
          label(r.to, 'to', to),
          apply,
        ]),
        error,
        body,
      ]),
    );

    let stop: (() => void) | undefined;
    const show = (): void => {
      error.textContent = '';
      if (from.value && to.value && from.value > to.value) {
        error.textContent = r.invalidRange;
        return;
      }
      const query = new URLSearchParams();
      if (from.value) query.set('from', from.value);
      if (to.value) query.set('to', to.value);
      const suffix = query.size > 0 ? `?${query}` : '';
      stop?.();
      stop = loadInto(
        body,
        async () => {
          const [dashboard, requests, settlements] = await Promise.all([
            api.get(`/reports/dashboard${suffix}`, dashboardSchema),
            api.get(`/reports/requests${suffix}`, requestsReportSchema),
            api.get(`/reports/settlements${suffix}`, settlementsReportSchema),
          ]);
          return { dashboard, requests, settlements };
        },
        (target, data) => {
          target.append(
            el('h2', { class: 'text-xl font-medium', text: r.dashboardTitle }),
            dashboardCards(data.dashboard),
            tables(r.requestsTitle, data.requests, requestStatusLabel),
            tables(r.settlementsTitle, data.settlements, settlementStatusLabel),
            el('p', { class: 'text-xs text-muted', text: r.settlementAmountHelp }),
          );
        },
      );
    };
    apply.addEventListener('click', show);
    show();
    return () => stop?.();
  };
}
