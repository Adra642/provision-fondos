import { el } from '../dom';

export interface Field {
  id: string;
  label: string;
  type: 'email' | 'password';
  autocomplete: string;
}

/** A labelled input row; the label is bound to the input for accessibility. */
export function fieldRow(field: Field): { row: HTMLElement; input: HTMLInputElement } {
  const input = el('input', {
    class:
      'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-slate-600 focus:outline-none',
    attrs: { id: field.id, name: field.id, type: field.type, autocomplete: field.autocomplete },
  });
  const label = el('label', {
    class: 'block text-sm font-medium',
    text: field.label,
    attrs: { for: field.id },
  });
  return { row: el('div', {}, [label, input]), input };
}

/** Live region where form errors appear. */
export function errorBox(): HTMLElement {
  return el('p', { class: 'text-sm text-red-700', attrs: { role: 'alert' } });
}

export const primaryButton =
  'w-full rounded bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50';
export const secondaryButton =
  'w-full rounded border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50';
export const cardClass = 'mx-auto mt-12 w-full max-w-md space-y-4 rounded-lg bg-white p-6 shadow';
export const linkClass = 'font-medium text-slate-900 underline';
