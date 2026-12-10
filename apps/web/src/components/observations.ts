import { el } from '../dom';
import { es } from '../i18n/es';
import { formatDateTime } from './format';
import { icon } from './icons';
import { cardClass } from './ui';

export interface Observation {
  author: string;
  text: string;
  at: string;
  /** The requester's answer; settlements have none. */
  reply?: string | null;
}

/** One observation with its author, date and the requester's answer, if any. */
export function observationCard(observation: Observation): HTMLElement {
  const card = el('div', { class: `${cardClass} space-y-2` }, [
    el('p', { class: 'flex items-center gap-2 text-sm text-muted' }, [
      icon('comment', 'size-4 shrink-0 text-amber-600 dark:text-amber-300'),
      `${observation.author} · ${formatDateTime(observation.at)}`,
    ]),
    el('p', { text: observation.text }),
  ]);
  if (observation.reply)
    card.append(
      el('p', {
        class: 'rounded-lg bg-subtle px-3 py-2 text-sm',
        text: `${es.requests.answer}: ${observation.reply}`,
      }),
    );
  return card;
}

/** All the observations of a record, or a placeholder saying there are none. */
export function observationList(observations: Observation[], empty: string): HTMLElement {
  if (observations.length === 0) {
    return el('p', {
      class: 'rounded-xl border border-dashed p-4 text-center text-muted',
      text: empty,
    });
  }
  return el(
    'ul',
    { class: 'space-y-2' },
    observations.map((o) => el('li', {}, [observationCard(o)])),
  );
}
