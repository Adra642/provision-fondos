import type { RequestDetail } from '@provision/shared';
import { el } from '../dom';
import { es } from '../i18n/es';
import { formatDateTime } from './format';

/** One observation with its author, date and the requester's answer, if any. */
export function observationCard(observation: RequestDetail['observations'][number]): HTMLElement {
  const card = el('div', { class: 'rounded border bg-white p-3' }, [
    el('p', {
      class: 'text-sm text-slate-500',
      text: `${observation.author} · ${formatDateTime(observation.at)}`,
    }),
    el('p', { text: observation.text }),
  ]);
  if (observation.reply)
    card.append(
      el('p', {
        class: 'mt-1 border-l-2 pl-2',
        text: `${es.requests.answer}: ${observation.reply}`,
      }),
    );
  return card;
}
