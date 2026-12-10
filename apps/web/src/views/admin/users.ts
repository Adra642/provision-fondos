import {
  type Department,
  departmentListSchema,
  PersonStatus,
  type User,
  userListSchema,
  userSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox } from '../../components/feedback';
import { checkbox, select } from '../../components/form';
import { page, pageTitle } from '../../components/page';
import { type Column, perRow, renderTable } from '../../components/table';
import { button, cellClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Administration of people: department, administrator flag and active flag. */
export function adminUsersView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const body = el('div');
    container.append(page('max-w-6xl', [pageTitle(es.admin.users, 'users'), error, body]));
    const load = async () => ({
      users: await api.get('/users', userListSchema),
      departments: await api.get('/departments', departmentListSchema),
    });
    return loadInto(body, load, (target, data, reload) => {
      target.append(
        renderTable(columns(api, data.departments, error, reload), data.users, es.admin.empty),
      );
    });
  };
}

function columns(
  api: ApiClient,
  departments: Department[],
  error: HTMLElement,
  reload: () => void,
): Column<User>[] {
  const choices = departments.map((d) => ({ value: d.id, label: d.name }));
  const controls = perRow((u: User) => ({
    department: select(
      es.admin.noDepartment,
      choices,
      { 'aria-label': `${es.admin.department} ${u.email}` },
      u.departmentId === null ? '' : String(u.departmentId),
      cellClass,
    ),
    isAdmin: checkbox(`${es.admin.isAdmin} ${u.email}`, u.isAdmin),
    active: checkbox(`${es.admin.active} ${u.email}`, u.status === PersonStatus.Active),
  }));

  const saveButton = (user: User): HTMLElement => {
    const save = button(es.common.save, { size: 'sm', icon: 'save' });
    save.addEventListener('click', () => {
      const { department, isAdmin, active } = controls(user);
      runAction({
        call: () =>
          api.patch(`/users/${user.id}`, userSchema, {
            departmentId: department.value === '' ? null : Number(department.value),
            isAdmin: isAdmin.checked,
            status: active.checked ? PersonStatus.Active : PersonStatus.Inactive,
          }),
        error,
        busy: save,
        success: es.admin.saved,
        done: reload,
      });
    });
    return el('div', { class: 'flex gap-2' }, [save]);
  };

  return [
    { header: es.admin.email, cell: (u) => u.email },
    {
      header: es.admin.name,
      cell: (u) =>
        [u.firstName, u.lastName1, u.lastName2].filter(Boolean).join(' ') || es.common.none,
    },
    { header: es.admin.department, cell: (u) => controls(u).department },
    { header: es.admin.isAdmin, cell: (u) => controls(u).isAdmin },
    { header: es.admin.active, cell: (u) => controls(u).active },
    { header: es.common.actions, cell: saveButton },
  ];
}
