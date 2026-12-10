import { el } from '../dom';
import { es } from '../i18n/es';
import { formatDateTime } from './format';
import { cardClass } from './ui';

export interface HistoryEntry {
  fromStatus: number | null;
  toStatus: number;
  actor: string;
  at: string;
}

/** State history as a vertical line of steps, oldest first; the last one is the current state. */
export function timeline(
  entries: HistoryEntry[],
  badge: (status: number) => HTMLElement,
): HTMLElement {
  return el(
    'ol',
    { class: 'ml-2 space-y-3 border-l-2 pl-5' },
    entries.map((entry, index) => {
      const current = index === entries.length - 1;
      const dot = current
        ? 'top-4 size-4 -left-[1.82rem] border-accent bg-accent ring-4 ring-blue-500/25'
        : 'top-1.5 size-3 -left-[1.69rem] border-accent bg-surface';
      const move = el('p', { class: 'flex flex-wrap items-center gap-2' }, [
        ...(entry.fromStatus === null
          ? []
          : [el('span', { class: 'opacity-60' }, [badge(entry.fromStatus)]), '→ ']),
        badge(entry.toStatus),
        ...(current
          ? [
              el('span', {
                class: 'ml-auto text-xs font-semibold text-accent dark:text-accent-strong',
                text: es.process.current,
              }),
            ]
          : []),
      ]);
      return el(
        'li',
        {
          class: `relative text-sm ${current ? `${cardClass} border-accent` : ''}`,
          attrs: current ? { 'aria-current': 'step' } : {},
        },
        [
          el('span', {
            class: `absolute rounded-full border-2 ${dot}`,
            attrs: { 'aria-hidden': 'true' },
          }),
          move,
          el('p', {
            class: 'mt-1 text-muted',
            text: `${entry.actor} · ${formatDateTime(entry.at)}`,
          }),
        ],
      );
    }),
  );
}
