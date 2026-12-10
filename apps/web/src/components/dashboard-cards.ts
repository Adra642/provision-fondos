import type { Dashboard } from '@provision/shared';
import { el } from '../dom';
import { es } from '../i18n/es';
import { formatMoney } from './format';
import { type IconName, icon } from './icons';
import { countUp, staggerIn } from './motion';
import { cardClass } from './ui';

const r = es.reports;

function card(title: string, symbol: IconName, count: number, details: string[]): HTMLElement {
  const figure = el('p', { class: 'text-3xl font-semibold' });
  countUp(figure, count);
  return el('div', { class: cardClass }, [
    el('div', { class: 'flex items-center justify-between gap-2' }, [
      el('p', { class: 'text-sm font-medium text-muted', text: title }),
      icon(symbol, 'size-5 shrink-0 text-accent'),
    ]),
    figure,
    ...details.map((text) => el('p', { class: 'text-sm text-muted', text })),
  ]);
}

/** Cards of the dashboard (decision 0016), without settlement figures when asked. */
export function dashboardCards(data: Dashboard, withSettlements = true): HTMLElement {
  const pair = (requests: number, settlements: number) => [
    `${requests} ${r.requestsLabel}`,
    ...(withSettlements ? [`${settlements} ${r.settlementsLabel}`] : []),
  ];
  const cards = [
    ...(withSettlements
      ? [
          card(r.executed, 'success', data.executed.settlements, [
            `${r.settlementsLabel}: ${formatMoney(data.executed.amount)}`,
          ]),
        ]
      : []),
    card(r.inProgress, 'clock', data.inProgress.requests + data.inProgress.settlements, [
      ...pair(data.inProgress.requests, data.inProgress.settlements),
      formatMoney(data.inProgress.amount),
    ]),
    card(
      r.observed,
      'comment',
      data.observed.requests + data.observed.settlements,
      pair(data.observed.requests, data.observed.settlements),
    ),
    card(r.cancelled, 'ban', data.cancelled.requests, [
      `${data.cancelled.requests} ${r.requestsLabel}`,
    ]),
    card(
      r.rejected,
      'close',
      data.rejected.requests + data.rejected.settlements,
      pair(data.rejected.requests, data.rejected.settlements),
    ),
  ];
  staggerIn(cards);
  const columns = withSettlements ? 'lg:grid-cols-5' : 'lg:grid-cols-4';
  return el('div', { class: `grid grid-cols-2 gap-3 ${columns}` }, cards);
}
