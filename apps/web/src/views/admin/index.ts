import {
  departmentListSchema,
  documentTypeListSchema,
  expenseTypeListSchema,
  userListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { type IconName, icon } from '../../components/icons';
import { pageTitle } from '../../components/page';
import { cardClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

interface Stat {
  label: string;
  value: number;
  /** Something the administrator should look at. */
  attention?: boolean;
}

interface Section {
  path: string;
  label: string;
  description: string;
  symbol: IconName;
  stats?: () => Promise<Stat[]>;
}

const sections = (api: ApiClient): Section[] => [
  {
    path: '/admin/usuarios',
    label: es.admin.users,
    description: es.admin.descriptions.users,
    symbol: 'users',
    stats: async () => {
      const users = (await api.get('/users', userListSchema)).filter((u) => u.status === 0);
      const pending = users.filter((u) => u.departmentId === null).length;
      return [
        { label: es.admin.stats.activeUsers, value: users.length },
        { label: es.admin.stats.pendingUsers, value: pending, attention: pending > 0 },
      ];
    },
  },
  {
    path: '/admin/departamentos',
    label: es.admin.departments,
    description: es.admin.descriptions.departments,
    symbol: 'department',
    stats: async () => {
      const departments = await api.get('/departments', departmentListSchema);
      const vacant = departments.filter((d) => d.managerId === null).length;
      return [
        { label: es.admin.stats.departments, value: departments.length },
        { label: es.admin.stats.withoutManager, value: vacant, attention: vacant > 0 },
      ];
    },
  },
  {
    path: '/admin/presupuestos',
    label: es.admin.budgets,
    description: es.admin.descriptions.budgets,
    symbol: 'wallet',
  },
  {
    path: '/admin/catalogos',
    label: es.admin.catalogs,
    description: es.admin.descriptions.catalogs,
    symbol: 'tags',
    stats: async () => {
      const [documents, expenses] = await Promise.all([
        api.get('/document-types', documentTypeListSchema),
        api.get('/expense-types', expenseTypeListSchema),
      ]);
      return [
        { label: es.admin.stats.documentTypes, value: documents.length },
        {
          label: es.admin.stats.activeExpenseTypes,
          value: expenses.filter((e) => e.active).length,
        },
      ];
    },
  },
  {
    path: '/admin/parametros',
    label: es.admin.parameters,
    description: es.admin.descriptions.parameters,
    symbol: 'settings',
  },
];

function statList(stats: Stat[]): HTMLElement[] {
  return stats.map((stat) =>
    el(
      'span',
      {
        class: `rounded-lg px-2 py-1 text-xs font-medium ${
          stat.attention ? 'bg-amber-500/15 text-warning' : 'bg-subtle text-muted'
        }`,
      },
      [`${stat.label}: ${stat.value}`],
    ),
  );
}

/** Entry page of the administration area: each section with what needs attention in it. */
export function adminIndexView(api: ApiClient): View {
  return (container) => {
    let disposed = false;
    const cards = sections(api).map((section) => {
      const stats = el('span', { class: 'flex flex-wrap gap-2' });
      // The figures are a help only: without them the card still leads to its screen.
      section.stats?.().then(
        (values) => {
          if (!disposed) stats.append(...statList(values));
        },
        () => {},
      );
      return el(
        'a',
        {
          class: `${cardClass} group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md`,
          attrs: { href: section.path },
        },
        [
          el('span', { class: 'flex items-center gap-3' }, [
            el('span', { class: 'rounded-xl bg-accent p-2 text-on-accent' }, [
              icon(section.symbol, 'size-6'),
            ]),
            el('span', { class: 'flex-1 text-lg font-semibold', text: section.label }),
            icon('arrow', 'size-5 shrink-0 text-muted transition group-hover:translate-x-1'),
          ]),
          el('span', { class: 'flex-1 text-sm text-muted', text: section.description }),
          stats,
        ],
      );
    });
    container.append(
      el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
        pageTitle(es.admin.title, 'settings'),
        el('div', { class: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }, cards),
      ]),
    );
    return () => {
      disposed = true;
    };
  };
}
