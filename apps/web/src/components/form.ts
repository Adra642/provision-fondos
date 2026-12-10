import { el } from '../dom';
import { inputClass } from './ui';

/** A label bound to its control, with an optional hint under it. */
export function field(
  label: string,
  id: string,
  control: HTMLElement,
  options: { hint?: string; class?: string } = {},
): HTMLElement {
  return el('div', { class: options.class }, [
    el('label', { class: 'block text-sm font-medium', text: label, attrs: { for: id } }),
    control,
    ...(options.hint ? [el('p', { class: 'text-xs text-muted', text: options.hint })] : []),
  ]);
}

/** An input with its current value. */
export function input(
  attrs: Record<string, string>,
  value = '',
  className = inputClass,
): HTMLInputElement {
  const control = el('input', { class: className, attrs: { type: 'text', ...attrs } });
  control.value = value;
  return control;
}

export function textarea(id: string, rows: number, value = ''): HTMLTextAreaElement {
  const control = el('textarea', { class: inputClass, attrs: { id, rows: String(rows) } });
  control.value = value;
  return control;
}

export interface Choice {
  value: string | number;
  label: string;
}

/** A dropdown whose first entry is the empty choice. */
export function select(
  empty: string,
  choices: readonly Choice[],
  attrs: Record<string, string>,
  value = '',
  className = inputClass,
): HTMLSelectElement {
  const control = el('select', { class: className, attrs }, [
    el('option', { text: empty, attrs: { value: '' } }),
    ...choices.map((choice) =>
      el('option', { text: choice.label, attrs: { value: String(choice.value) } }),
    ),
  ]);
  control.value = value;
  return control;
}

export function checkbox(label: string, checked: boolean, className = ''): HTMLInputElement {
  const control = el('input', {
    class: className,
    attrs: { type: 'checkbox', 'aria-label': label },
  });
  control.checked = checked;
  return control;
}

/** A form the app validates itself: no native validation and no page reload on submit. */
export function form(className: string, children: Node[], onSubmit: () => void): HTMLFormElement {
  const element = el('form', { class: className, attrs: { novalidate: '' } }, children);
  element.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit();
  });
  return element;
}
