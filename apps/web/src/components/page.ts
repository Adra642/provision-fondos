import { el } from '../dom';
import { type IconName, icon } from './icons';

/** A screen's title with the icon its navigation entry uses. */
export function pageTitle(text: string, symbol: IconName): HTMLElement {
  return el('h1', { class: 'flex items-center gap-3 text-2xl font-semibold' }, [
    el('span', { class: 'rounded-xl bg-accent p-2 text-on-accent' }, [icon(symbol, 'size-5')]),
    text,
  ]);
}

/** What a list shows when it has nothing. */
export function emptyState(text: string): HTMLElement {
  return el('div', { class: 'rounded-xl border border-dashed p-6 text-center text-muted' }, [
    icon('inbox', 'mx-auto mb-2 size-8'),
    el('p', { text }),
  ]);
}
