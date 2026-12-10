import {
  type RequestsReport,
  requestsReportSchema,
  type SettlementsReport,
  settlementsReportSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { formatMoney, requestStatusLabel, settlementStatusLabel } from '../../components/format';
import { pageTitle } from '../../components/page';
import { type Column, renderTable } from '../../components/table';
import { button, cardClass, inputClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

const r = es.reports;

/** AAAA-MM-DD of a local date, as date inputs expect it. */
function inputDate(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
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
 * Queries: request and settlement totals, with an optional date
 * range. The API limits every figure to what the person may read.
 */
export function reportsView(api: ApiClient, showSettlements = () => true): View {
  return (container) => {
    const withSettlements = showSettlements();
    const from = el('input', { class: inputClass, attrs: { id: 'from', type: 'date' } });
    const to = el('input', { class: inputClass, attrs: { id: 'to', type: 'date' } });
    const apply = button(r.apply, { icon: 'search' });
    const preset = (text: string, range: () => [string, string]) => {
      const control = button(text, { variant: 'secondary', size: 'sm' });
      control.classList.add('text-sm');
      control.addEventListener('click', () => {
        [from.value, to.value] = range();
        show();
      });
      return control;
    };
    const error = errorBox();
    const body = el('div', { class: 'space-y-6' });
    const label = (text: string, id: string, input: HTMLElement) =>
      el('div', { class: 'min-w-40 flex-1' }, [
        el('label', { class: 'block text-sm font-medium', text, attrs: { for: id } }),
        input,
      ]);
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        pageTitle(r.title, 'chart'),
        el('section', { class: `${cardClass} space-y-3`, attrs: { 'aria-label': r.period } }, [
          el('div', { class: 'flex flex-wrap items-center gap-2' }, [
            el('h2', { class: 'mr-auto font-medium', text: r.period }),
            preset(r.thisMonth, () => {
              const now = new Date();
              return [
                inputDate(new Date(now.getFullYear(), now.getMonth(), 1)),
                inputDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
              ];
            }),
            preset(r.thisYear, () => {
              const year = new Date().getFullYear();
              return [`${year}-01-01`, `${year}-12-31`];
            }),
            preset(r.allTime, () => ['', '']),
          ]),
          el('div', { class: 'flex flex-wrap items-end gap-3' }, [
            label(r.from, 'from', from),
            label(r.to, 'to', to),
            apply,
          ]),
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
          const [requests, settlements] = await Promise.all([
            api.get(`/reports/requests${suffix}`, requestsReportSchema),
            withSettlements
              ? api.get(`/reports/settlements${suffix}`, settlementsReportSchema)
              : null,
          ]);
          return { requests, settlements };
        },
        (target, data) => {
          target.append(tables(r.requestsTitle, data.requests, requestStatusLabel));
          if (data.settlements) {
            target.append(
              tables(r.settlementsTitle, data.settlements, settlementStatusLabel),
              el('p', { class: 'text-xs text-muted', text: r.settlementAmountHelp }),
            );
          }
        },
      );
    };
    apply.addEventListener('click', show);
    show();
    return () => stop?.();
  };
}
