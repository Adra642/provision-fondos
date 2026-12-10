import { el } from '../dom';
import { cardClass } from './ui';

/** One labelled value of a record. */
export function factRow(label: string, value: string | Node): HTMLElement {
  return el('div', { class: 'flex flex-col py-1 sm:flex-row sm:gap-2' }, [
    el('dt', { class: 'w-56 shrink-0 text-muted', text: label }),
    el('dd', {}, [value]),
  ]);
}

/** The card listing the labelled values of a record. */
export function factCard(children: Node[]): HTMLElement {
  return el('dl', { class: cardClass }, children);
}
