import { type SettlementSummary, settlementListSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { formatDate, formatMoney } from '../../components/format';
import { pageTitle } from '../../components/page';
import { settlementStatusBadge } from '../../components/status-badge';
import { type Column, renderTable } from '../../components/table';
import { linkClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Table columns shared by the settlement list and the inbox. */
export const settlementColumns: Column<SettlementSummary>[] = [
  {
    header: es.settlements.id,
    cell: (s) =>
      el('a', { class: linkClass, text: `#${s.id}`, attrs: { href: `/liquidaciones/${s.id}` } }),
  },
  { header: es.settlements.request, cell: (s) => `#${s.requestId} · ${s.requestTitle}` },
  { header: es.settlements.requester, cell: (s) => s.requester.name },
  { header: es.settlements.department, cell: (s) => s.department?.name ?? es.common.none },
  { header: es.settlements.requestAmount, cell: (s) => formatMoney(s.requestAmount) },
  { header: es.settlements.date, cell: (s) => formatDate(s.date) },
  {
    header: es.settlements.status,
    cell: (s) => {
      const cell = el('span', { class: 'flex flex-wrap items-center gap-1' }, [
        settlementStatusBadge(s.status),
      ]);
      if (s.overdue) {
        cell.append(
          el('span', {
            class: 'rounded bg-red-500/15 px-2 py-0.5 text-xs font-medium text-danger',
            text: es.settlements.overdue,
          }),
        );
      }
      return cell;
    },
  },
];

/** Settlement list: everything the person may read. */
export function settlementListView(api: ApiClient): View {
  return (container) => {
    const body = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        pageTitle(es.settlements.title, 'settlement'),
        body,
      ]),
    );
    return loadInto(
      body,
      () => api.get('/settlements', settlementListSchema),
      (target, rows) => {
        target.append(renderTable(settlementColumns, rows, es.settlements.empty));
      },
    );
  };
}
