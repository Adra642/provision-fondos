import { type RequestSummary, requestListSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { formatDate, formatMoney } from '../../components/format';
import { icon } from '../../components/icons';
import { pageTitle } from '../../components/page';
import { requestStatusBadge } from '../../components/status-badge';
import { type Column, renderTable } from '../../components/table';
import { buttonClass, linkClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Table columns shared by the request list and the inbox. */
export const requestColumns: Column<RequestSummary>[] = [
  {
    header: es.requests.id,
    cell: (r) =>
      el('a', { class: linkClass, text: `#${r.id}`, attrs: { href: `/solicitudes/${r.id}` } }),
  },
  { header: es.requests.name, cell: (r) => r.title },
  { header: es.requests.requester, cell: (r) => r.requester.name },
  { header: es.requests.department, cell: (r) => r.department?.name ?? es.common.none },
  { header: es.requests.amount, cell: (r) => formatMoney(r.amount) },
  { header: es.requests.date, cell: (r) => formatDate(r.requestDate) },
  { header: es.requests.status, cell: (r) => requestStatusBadge(r.status) },
];

/** Request list. With `inbox` it shows only what waits for the signed-in person. */
export function requestListView(
  api: ApiClient,
  options: { inbox: boolean; canCreate: () => boolean },
): View {
  return (container) => {
    const title = options.inbox ? es.requests.inboxTitle : es.requests.title;
    const header = el('div', { class: 'flex items-center justify-between' }, [
      pageTitle(title, 'request'),
    ]);
    if (!options.inbox && options.canCreate()) {
      header.append(
        el('a', { class: buttonClass(), attrs: { href: '/solicitudes/nueva' } }, [
          icon('add'),
          es.requests.newButton,
        ]),
      );
    }
    const body = el('div');
    container.append(el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [header, body]));
    const path = options.inbox ? '/requests?inbox=true' : '/requests';
    return loadInto(
      body,
      () => api.get(path, requestListSchema),
      (target, rows) => {
        target.append(
          renderTable(
            requestColumns,
            rows,
            options.inbox ? es.requests.inboxEmpty : es.requests.empty,
          ),
        );
      },
    );
  };
}
