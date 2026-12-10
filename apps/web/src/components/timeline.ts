import { el } from '../dom';

/** State history as a vertical line of steps, oldest first. */
export function timeline(entries: string[]): HTMLElement {
  return el(
    'ol',
    { class: 'ml-2 space-y-4 border-l-2 pl-5' },
    entries.map((text) =>
      el('li', { class: 'relative text-sm' }, [
        el('span', {
          class: 'absolute top-1 -left-[1.72rem] size-3 rounded-full border-2 bg-surface',
          attrs: { 'aria-hidden': 'true', style: 'border-color: var(--color-accent)' },
        }),
        text,
      ]),
    ),
  );
}
