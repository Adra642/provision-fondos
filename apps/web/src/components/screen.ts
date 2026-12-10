import { el } from '../dom';
import { title } from './page';
import { linkClass, screenClass } from './ui';

/** A narrow centred panel for one-form screens; a plain string becomes its title. */
export function screen(heading: string | Node, children: Node[]): HTMLElement {
  const header = typeof heading === 'string' ? title(heading) : heading;
  return el('main', { class: screenClass }, [header, ...children]);
}

/** The line under a form that leads to another screen. */
export function linkLine(text: string, href: string, lead?: string): HTMLElement {
  return el('p', { class: 'text-sm' }, [
    ...(lead ? [`${lead} `] : []),
    el('a', { class: linkClass, text, attrs: { href } }),
  ]);
}

/** Where a form announces that something went well. */
export function statusLine(): HTMLElement {
  return el('p', { class: 'text-sm text-success', attrs: { role: 'status' } });
}
