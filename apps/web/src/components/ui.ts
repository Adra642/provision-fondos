import { el } from '../dom';
import { type IconName, icon } from './icons';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'link';

export interface ButtonStyle {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  /** Full width. */
  block?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent shadow-sm hover:bg-accent-strong',
  secondary: 'border bg-surface hover:bg-subtle',
  danger: 'border bg-surface text-danger hover:bg-subtle',
  link: 'text-accent hover:underline dark:text-accent-strong',
};

/** Classes of a button, or of a link that looks like one. */
export function buttonClass({
  variant = 'primary',
  size = 'md',
  block = false,
}: ButtonStyle = {}): string {
  const box = variant === 'link' ? '' : size === 'sm' ? 'px-3 py-1' : 'px-4 py-2';
  const width = block ? 'flex w-full' : 'inline-flex';
  return `${width} items-center justify-center gap-2 rounded-lg font-medium transition active:scale-95 disabled:pointer-events-none disabled:opacity-50 ${box} ${VARIANTS[variant]}`;
}

export interface ButtonOptions extends ButtonStyle {
  icon?: IconName;
  type?: 'button' | 'submit';
}

/** A button with an optional leading icon; the text is always its accessible name. */
export function button(text: string, options: ButtonOptions = {}): HTMLButtonElement {
  return el(
    'button',
    { class: buttonClass(options), attrs: { type: options.type ?? 'button' } },
    options.icon ? [icon(options.icon), text] : [text],
  );
}

/** Locks a button while its action runs and shows a spinner in place of its icon. */
export function setBusy(target: HTMLButtonElement, busy: boolean): void {
  target.disabled = busy;
  target.querySelector(':scope > .spinner')?.remove();
  if (busy) {
    target.setAttribute('aria-busy', 'true');
    target.prepend(icon('loading', 'spinner size-4 shrink-0 animate-spin'));
  } else {
    target.removeAttribute('aria-busy');
  }
}

export const cardClass = 'rounded-xl border bg-surface p-4 shadow-sm';
/** A narrow centered panel for one-form screens. */
export const screenClass =
  'mx-auto mt-12 w-full max-w-md space-y-4 rounded-xl border bg-surface p-6 shadow-sm';
export const inputClass = 'mt-1 w-full rounded-lg border px-3 py-2';
/** The compact control used inside tables and toolbars. */
export const cellClass = 'rounded-lg border px-3 py-1.5';
export const linkClass =
  'font-medium text-accent underline-offset-2 hover:underline dark:text-accent-strong';
