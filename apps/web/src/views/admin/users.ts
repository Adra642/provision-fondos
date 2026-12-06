import {
  type Department,
  departmentListSchema,
  type User,
  userListSchema,
  userSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { actionErrorText } from '../../components/messages';
import { type Column, renderTable } from '../../components/table';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

/** Administration of people: department, administrator flag, active flag and re-hire. */
export function adminUsersView(api: ApiClient): View {
  return (container) => {
    const message = el('p', { class: 'text-sm text-green-800', attrs: { role: 'status' } });
    const error = errorBox();
    const body = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-6xl space-y-4 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.admin.users }),
        message,
        error,
        body,
      ]),
    );
    const load = async () => ({
      users: await api.get('/users', userListSchema),
      departments: await api.get('/departments', departmentListSchema),
    });
    return loadInto(body, load, (target, data, reload) => {
      const report = (ok: string | null, failure?: unknown) => {
        message.textContent = ok ?? '';
        error.textContent = failure ? actionErrorText(failure) : '';
      };
      target.append(
        renderTable(columns(api, data.departments, report, reload), data.users, es.admin.empty),
      );
    });
  };
}

function columns(
  api: ApiClient,
  departments: Department[],
  report: (ok: string | null, failure?: unknown) => void,
  reload: () => void,
): Column<User>[] {
  return [
    { header: es.admin.email, cell: (u) => u.email },
    {
      header: es.admin.name,
      cell: (u) =>
        [u.firstName, u.lastName1, u.lastName2].filter(Boolean).join(' ') || es.common.none,
    },
    {
      header: es.admin.department,
      cell: (u) => {
        const select = el(
          'select',
          {
            class: 'rounded border px-2 py-1',
            attrs: { 'aria-label': `${es.admin.department} ${u.email}` },
          },
          [
            el('option', { text: es.admin.noDepartment, attrs: { value: '' } }),
            ...departments.map((d) =>
              el('option', { text: d.name, attrs: { value: String(d.id) } }),
            ),
          ],
        );
        select.value = u.departmentId === null ? '' : String(u.departmentId);
        select.dataset.userId = String(u.id);
        return select;
      },
    },
    {
      header: es.admin.isAdmin,
      cell: (u) =>
        el('input', {
          attrs: {
            type: 'checkbox',
            'aria-label': `${es.admin.isAdmin} ${u.email}`,
            ...(u.isAdmin ? { checked: '' } : {}),
          },
        }),
    },
    {
      header: es.admin.active,
      cell: (u) =>
        el('input', {
          attrs: {
            type: 'checkbox',
            'aria-label': `${es.admin.active} ${u.email}`,
            ...(u.status === 0 ? { checked: '' } : {}),
          },
        }),
    },
    {
      header: es.common.actions,
      cell: (u) => actionsCell(api, u, report, reload),
    },
  ];
}

function actionsCell(
  api: ApiClient,
  user: User,
  report: (ok: string | null, failure?: unknown) => void,
  reload: () => void,
): HTMLElement {
  const save = el('button', {
    class: 'rounded bg-slate-900 px-2 py-1 text-white',
    text: es.common.save,
    attrs: { type: 'button' },
  });
  const rehire = el('button', {
    class: 'ml-2 rounded border px-2 py-1',
    text: es.admin.rehire,
    attrs: { type: 'button' },
  });
  const cell = el('div', {}, [save, rehire]);

  save.addEventListener('click', () => {
    const rowEl = save.closest('tr');
    const select = rowEl?.querySelector('select');
    const boxes = rowEl?.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    if (!select || !boxes || boxes.length < 2) return;
    save.disabled = true;
    const departmentId = select.value === '' ? null : Number(select.value);
    api
      .patch(`/users/${user.id}`, userSchema, {
        departmentId,
        isAdmin: boxes[0]?.checked ?? false,
        status: boxes[1]?.checked ? 0 : 1,
      })
      .then(
        () => {
          report(es.admin.saved);
          reload();
        },
        (failure: unknown) => {
          report(null, failure);
          save.disabled = false;
        },
      );
  });

  rehire.addEventListener('click', () => {
    rehire.disabled = true;
    api.post(`/users/${user.id}/rehire`, userSchema).then(
      () => {
        report(es.admin.rehireDone);
        reload();
      },
      (failure: unknown) => {
        report(null, failure);
        rehire.disabled = false;
      },
    );
  });
  return cell;
}
