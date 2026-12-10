import {
  type Department,
  departmentListSchema,
  departmentSchema,
  PersonStatus,
  type User,
  userListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox } from '../../components/feedback';
import { field, form, input, select } from '../../components/form';
import { icon } from '../../components/icons';
import { emptyState, page, pageTitle, subtitle } from '../../components/page';
import { pill } from '../../components/status-badge';
import { button, cardClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

interface Screen {
  api: ApiClient;
  users: User[];
  error: HTMLElement;
  reload: () => void;
}

/** Administration of departments: create and assign the manager among active members. */
export function adminDepartmentsView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const body = el('div');
    container.append(
      page('max-w-4xl', [pageTitle(es.admin.departments, 'department'), error, body]),
    );
    const load = async () => ({
      departments: await api.get('/departments', departmentListSchema),
      users: await api.get('/users', userListSchema),
    });
    return loadInto(body, load, (target, { departments, users }, reload) => {
      const screen = { api, users, error, reload };
      const list =
        departments.length === 0
          ? emptyState(es.admin.empty)
          : el(
              'ul',
              { class: 'grid gap-4 sm:grid-cols-2' },
              departments.map((d) => card(screen, d)),
            );
      target.append(el('div', { class: 'space-y-4' }, [createForm(screen), list]));
    });
  };
}

/** The manager dropdown saves as soon as it changes. */
function managerField({ api, users, error, reload }: Screen, department: Department): HTMLElement {
  const members = users.filter(
    (u) => u.departmentId === department.id && u.status === PersonStatus.Active,
  );
  const manager = select(
    es.admin.noManager,
    members.map((m) => ({ value: m.id, label: m.email })),
    { 'aria-label': `${es.admin.manager} ${department.name}` },
    department.managerId === null ? '' : String(department.managerId),
  );
  manager.addEventListener('change', () =>
    runAction({
      call: () =>
        api.patch(`/departments/${department.id}`, departmentSchema, {
          managerId: manager.value === '' ? null : Number(manager.value),
        }),
      error,
      lock: [manager],
      success: es.admin.saved,
      done: reload,
    }),
  );
  return el('div', {}, [
    el('span', { class: 'block text-sm font-medium', text: es.admin.manager }),
    manager,
    ...(members.length === 0
      ? [el('p', { class: 'mt-1 text-xs text-muted', text: es.admin.noMembers })]
      : []),
  ]);
}

function card(screen: Screen, d: Department): HTMLElement {
  const count = `${d.memberCount} ${d.memberCount === 1 ? es.admin.memberCount : es.admin.membersCount}`;
  return el('li', { class: `${cardClass} space-y-3` }, [
    el('div', { class: 'flex items-start gap-3' }, [
      el('span', { class: 'rounded-xl bg-subtle p-2 text-accent' }, [icon('department', 'size-5')]),
      el('div', { class: 'min-w-0 flex-1' }, [
        el('h2', { class: 'font-semibold', text: d.name }),
        el('p', { class: 'flex items-center gap-1 text-sm text-muted' }, [icon('users'), count]),
      ]),
      ...(d.managerId === null ? [pill(es.admin.noManager, 'bg-amber-500/15 text-warning')] : []),
    ]),
    managerField(screen, d),
  ]);
}

function createForm({ api, error, reload }: Screen): HTMLElement {
  const name = input({ id: 'newDepartment', maxlength: '100' });
  const create = button(es.common.create, { type: 'submit', icon: 'add' });
  return form(
    `${cardClass} space-y-3`,
    [
      subtitle(es.admin.newDepartmentTitle),
      el('div', { class: 'flex flex-wrap items-end gap-3' }, [
        field(es.admin.newDepartment, 'newDepartment', name, { class: 'min-w-56 flex-1' }),
        create,
      ]),
    ],
    () => {
      if (!name.value.trim()) return;
      runAction({
        call: () => api.post('/departments', departmentSchema, { name: name.value }),
        error,
        busy: create,
        success: es.admin.saved,
        done: reload,
      });
    },
  );
}
