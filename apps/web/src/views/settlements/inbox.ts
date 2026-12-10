import { requestListSchema, settlementListSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { pageTitle } from '../../components/page';
import { renderTable } from '../../components/table';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { requestColumns } from '../requests/list';
import { settlementColumns } from './list';

/**
 * Inbox: requests and settlements that wait for the signed-in person. Each list is
 * fetched from the API, which decides what needs attention; the web only shows it.
 */
export function inboxView(api: ApiClient, showSettlements = () => true): View {
  return (container) => {
    const withSettlements = showSettlements();
    const body = el('div', { class: 'space-y-6' });
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        pageTitle(es.requests.inboxTitle, 'inbox'),
        body,
      ]),
    );
    return loadInto(
      body,
      async () => {
        const [requests, settlements] = await Promise.all([
          api.get('/requests?inbox=true', requestListSchema),
          withSettlements ? api.get('/settlements?inbox=true', settlementListSchema) : [],
        ]);
        return { requests, settlements };
      },
      (target, { requests, settlements }) => {
        target.append(
          el('section', { class: 'space-y-2' }, [
            el('h2', { class: 'text-lg font-medium', text: es.settlements.requestsSection }),
            renderTable(requestColumns, requests, es.requests.inboxEmpty),
          ]),
          ...(withSettlements
            ? [
                el('section', { class: 'space-y-2' }, [
                  el('h2', { class: 'text-lg font-medium', text: es.settlements.title }),
                  renderTable(settlementColumns, settlements, es.settlements.inboxEmpty),
                ]),
              ]
            : []),
        );
      },
    );
  };
}
