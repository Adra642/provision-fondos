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

export type PageWidth = 'max-w-3xl' | 'max-w-4xl' | 'max-w-5xl' | 'max-w-6xl';

/** The centred column every screen of the app uses. */
export function page(width: PageWidth, children: Node[]): HTMLElement {
  return el('main', { class: `mx-auto ${width} space-y-4 p-6` }, children);
}

/** Title of a screen that has no navigation entry of its own. */
export function title(text: string): HTMLElement {
  return el('h1', { class: 'text-2xl font-semibold', text });
}

/** Title of a block inside a screen. */
export function subtitle(text: string): HTMLElement {
  return el('h2', { class: 'text-lg font-medium', text });
}
