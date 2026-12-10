import { el } from '../dom';
import { es } from '../i18n/es';
import { type IconName, icon } from './icons';
import { cardClass } from './ui';

const LINKS: { path: string; label: string; symbol: IconName }[] = [
  { path: '/admin/usuarios', label: es.admin.users, symbol: 'users' },
  { path: '/admin/departamentos', label: es.admin.departments, symbol: 'department' },
  { path: '/admin/presupuestos', label: es.admin.budgets, symbol: 'wallet' },
  { path: '/admin/catalogos', label: es.admin.catalogs, symbol: 'tags' },
  { path: '/admin/parametros', label: es.admin.parameters, symbol: 'settings' },
];

/** Tiles leading to each administration screen. */
export function adminLinks(): HTMLElement {
  return el(
    'div',
    { class: 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5' },
    LINKS.map(({ path, label, symbol }) =>
      el(
        'a',
        {
          class: `${cardClass} flex flex-col items-center gap-2 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:border-accent`,
          attrs: { href: path },
        },
        [icon(symbol, 'size-6 text-accent'), label],
      ),
    ),
  );
}
