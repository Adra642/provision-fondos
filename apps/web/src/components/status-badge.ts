import { el } from '../dom';
import { requestStatusLabel, settlementStatusLabel } from './format';

const COLORS: Record<number, string> = {
  0: 'bg-slate-200 text-slate-800',
  1: 'bg-blue-100 text-blue-800',
  2: 'bg-green-100 text-green-800',
  3: 'bg-amber-100 text-amber-800',
  4: 'bg-red-100 text-red-800',
  5: 'bg-indigo-100 text-indigo-800',
  6: 'bg-zinc-200 text-zinc-700',
};

function badge(status: number, text: string): HTMLElement {
  return el('span', {
    class: `rounded px-2 py-0.5 text-xs font-medium ${COLORS[status] ?? COLORS[0]}`,
    text,
  });
}

/** Colored label of a request status. */
export function requestStatusBadge(status: number): HTMLElement {
  return badge(status, requestStatusLabel(status));
}

/** Colored label of a settlement status. */
export function settlementStatusBadge(status: number): HTMLElement {
  return badge(status, settlementStatusLabel(status));
}
