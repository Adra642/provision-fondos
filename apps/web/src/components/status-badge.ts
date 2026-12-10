import { el } from '../dom';
import { requestStatusLabel, settlementStatusLabel } from './format';

const COLORS: Record<number, string> = {
  0: 'bg-slate-500/15 text-slate-800 dark:text-slate-200',
  1: 'bg-blue-500/15 text-blue-800 dark:text-blue-200',
  2: 'bg-green-500/15 text-green-800 dark:text-green-200',
  3: 'bg-amber-500/15 text-amber-800 dark:text-amber-200',
  4: 'bg-red-500/15 text-red-800 dark:text-red-200',
  5: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200',
  6: 'bg-zinc-500/15 text-zinc-800 dark:text-zinc-200',
};

/** A small coloured label, with an optional explanation on hover. */
export function pill(text: string, colors = '', help?: string): HTMLElement {
  return el('span', {
    class: `rounded px-2 py-0.5 text-xs font-medium ${colors}`,
    text,
    ...(help && { attrs: { title: help } }),
  });
}

function badge(status: number, text: string): HTMLElement {
  return pill(text, COLORS[status] ?? COLORS[0]);
}

/** Colored label of a request status. */
export function requestStatusBadge(status: number): HTMLElement {
  return badge(status, requestStatusLabel(status));
}

/** Colored label of a settlement status. */
export function settlementStatusBadge(status: number): HTMLElement {
  return badge(status, settlementStatusLabel(status));
}
