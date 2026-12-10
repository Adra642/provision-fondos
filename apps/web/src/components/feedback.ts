import { el } from '../dom';
import { icon } from './icons';

/** Live region where errors appear; it takes no room while empty. */
export function errorBox(): HTMLElement {
  return el('p', {
    class:
      'flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-medium text-danger empty:sr-only',
    attrs: { role: 'alert' },
  });
}

/** Writes an error with its icon into the box; an empty message hides the box. */
export function showError(box: HTMLElement, message: string): void {
  box.replaceChildren(...(message ? [icon('error', 'size-5 shrink-0'), message] : []));
}
