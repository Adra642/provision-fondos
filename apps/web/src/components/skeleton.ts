import { el } from '../dom';
import { es } from '../i18n/es';

const bar = (width: string): HTMLElement =>
  el('div', {
    class: `h-4 animate-pulse rounded bg-line ${width}`,
    attrs: { 'aria-hidden': 'true' },
  });

/** Placeholder shaped like content, with the loading text for screen readers. */
export function skeleton(): HTMLElement {
  return el('div', { class: 'space-y-3 p-6' }, [
    el('p', { class: 'sr-only', text: es.common.loading, attrs: { role: 'status' } }),
    bar('w-1/3'),
    bar('w-full'),
    bar('w-5/6'),
    bar('w-2/3'),
  ]);
}
