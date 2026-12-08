import { el } from '../dom';
import { es } from '../i18n/es';

export interface Field {
  id: string;
  label: string;
  type: 'email' | 'password';
  autocomplete: string;
}

/**
 * A labelled input row; the label is bound to the input for accessibility. Passwords get a
 * show/hide button. The email is a text input on purpose: browsers silently strip spaces from
 * `type="email"`, and the form must see them to reject them.
 */
export function fieldRow(field: Field): { row: HTMLElement; input: HTMLInputElement } {
  const input = el('input', {
    class:
      'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-slate-600 focus:outline-none',
    attrs: {
      id: field.id,
      name: field.id,
      type: field.type === 'email' ? 'text' : 'password',
      autocomplete: field.autocomplete,
      ...(field.type === 'email'
        ? { inputmode: 'email', autocapitalize: 'none', spellcheck: 'false' }
        : {}),
    },
  });
  const label = el('label', {
    class: 'block text-sm font-medium',
    text: field.label,
    attrs: { for: field.id },
  });
  const control =
    field.type === 'password'
      ? el('div', { class: 'flex items-end gap-2' }, [input, visibilityToggle(input)])
      : input;
  return { row: el('div', {}, [label, control]), input };
}

function visibilityToggle(input: HTMLInputElement): HTMLButtonElement {
  const button = el('button', {
    class: 'rounded border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100',
    attrs: { type: 'button' },
  });
  const render = (visible: boolean): void => {
    input.type = visible ? 'text' : 'password';
    button.textContent = visible ? es.password.hide : es.password.show;
    button.setAttribute('aria-label', visible ? es.password.hideLabel : es.password.showLabel);
    button.setAttribute('aria-pressed', String(visible));
  };
  button.addEventListener('click', () => render(input.type === 'password'));
  render(false);
  return button;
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
