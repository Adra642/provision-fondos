import { linkClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Entry page of the administration area. */
export const adminIndexView: View = (container) => {
  const link = (text: string, href: string) =>
    el('li', {}, [el('a', { class: linkClass, text, attrs: { href } })]);
  container.append(
    el('main', { class: 'mx-auto max-w-3xl space-y-4 p-6' }, [
      el('h1', { class: 'text-2xl font-semibold', text: es.admin.title }),
      el('ul', { class: 'list-disc space-y-1 pl-6' }, [
        link(es.admin.users, '/admin/usuarios'),
        link(es.admin.departments, '/admin/departamentos'),
        link(es.admin.budgets, '/admin/presupuestos'),
        link(es.admin.catalogs, '/admin/catalogos'),
        link(es.admin.parameters, '/admin/parametros'),
      ]),
    ]),
  );
  return undefined;
};
