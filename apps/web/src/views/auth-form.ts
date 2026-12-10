import { icon } from '../components/icons';
import { buttonClass, inputClass } from '../components/ui';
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
    class: inputClass,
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
    class: `${buttonClass({ variant: 'secondary', size: 'sm' })} mt-1 w-32 shrink-0 self-stretch text-sm`,
    attrs: { type: 'button' },
  });
  const render = (visible: boolean): void => {
    input.type = visible ? 'text' : 'password';
    button.replaceChildren(
      icon(visible ? 'eyeOff' : 'eye'),
      visible ? es.password.hide : es.password.show,
    );
    button.setAttribute('aria-label', visible ? es.password.hideLabel : es.password.showLabel);
    button.setAttribute('aria-pressed', String(visible));
  };
  button.addEventListener('click', () => render(input.type === 'password'));
  render(false);
  return button;
}

/** Live region where form errors appear; it takes no room while empty. */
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
