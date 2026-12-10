import {
  type Department,
  departmentListSchema,
  departmentSchema,
  userListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { actionErrorText } from '../../components/messages';
import { renderTable } from '../../components/table';
import { buttonClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

/** Administration of departments: create and assign the manager among active members. */
export function adminDepartmentsView(api: ApiClient): View {
  return (container) => {
    const message = el('p', { class: 'text-sm text-success', attrs: { role: 'status' } });
    const error = errorBox();
    const body = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-4xl space-y-4 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.admin.departments }),
        message,
        error,
        body,
      ]),
    );
    const load = async () => ({
      departments: await api.get('/departments', departmentListSchema),
      users: await api.get('/users', userListSchema),
    });
    return loadInto(body, load, (target, { departments, users }, reload) => {
      const report = (ok: string | null, failure?: unknown) => {
        message.textContent = ok ?? '';
        error.textContent = failure ? actionErrorText(failure) : '';
      };
      const table = renderTable(
        [
          { header: es.admin.name, cell: (d: Department) => d.name },
          { header: es.admin.members, cell: (d) => String(d.memberCount) },
          {
            header: es.admin.manager,
            cell: (d) => {
              const members = users.filter((u) => u.departmentId === d.id && u.status === 0);
              const select = el(
                'select',
                {
                  class: 'rounded border px-2 py-1',
                  attrs: { 'aria-label': `${es.admin.manager} ${d.name}` },
                },
                [
                  el('option', { text: es.admin.noManager, attrs: { value: '' } }),
                  ...members.map((m) =>
                    el('option', { text: m.email, attrs: { value: String(m.id) } }),
                  ),
                ],
              );
              select.value = d.managerId === null ? '' : String(d.managerId);
              select.addEventListener('change', () => {
                api
                  .patch(`/departments/${d.id}`, departmentSchema, {
                    managerId: select.value === '' ? null : Number(select.value),
                  })
                  .then(
                    () => {
                      report(es.admin.saved);
                      reload();
                    },
                    (failure: unknown) => report(null, failure),
                  );
              });
              return select;
            },
          },
        ],
        departments,
        es.admin.empty,
      );

      const name = el('input', {
        class: 'rounded border px-3 py-2',
        attrs: { id: 'newDepartment', type: 'text', maxlength: '100' },
      });
      const create = el('button', {
        class: buttonClass(),
        text: es.common.create,
        attrs: { type: 'submit' },
      });
      const form = el('form', { class: 'flex items-end gap-2', attrs: { novalidate: '' } }, [
        el('div', {}, [
          el('label', {
            class: 'block text-sm font-medium',
            text: es.admin.newDepartment,
            attrs: { for: 'newDepartment' },
          }),
          name,
        ]),
        create,
      ]);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!name.value.trim()) return;
        api.post('/departments', departmentSchema, { name: name.value }).then(
          () => {
            report(es.admin.saved);
            reload();
          },
          (failure: unknown) => report(null, failure),
        );
      });
      target.append(table, form);
    });
  };
}
