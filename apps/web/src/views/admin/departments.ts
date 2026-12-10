import {
  type Department,
  departmentListSchema,
  departmentSchema,
  userListSchema,
} from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { icon } from '../../components/icons';
import { actionErrorText } from '../../components/messages';
import { emptyState, pageTitle } from '../../components/page';
import { showToast } from '../../components/toast';
import { button, cardClass, inputClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

/** Administration of departments: create and assign the manager among active members. */
export function adminDepartmentsView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const body = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-4xl space-y-4 p-6' }, [
        pageTitle(es.admin.departments, 'department'),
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
        if (ok) showToast(ok);
        error.textContent = failure ? actionErrorText(failure) : '';
      };
      const managerSelect = (d: Department): HTMLElement => {
        const members = users.filter((u) => u.departmentId === d.id && u.status === 0);
        const select = el(
          'select',
          { class: inputClass, attrs: { 'aria-label': `${es.admin.manager} ${d.name}` } },
          [
            el('option', { text: es.admin.noManager, attrs: { value: '' } }),
            ...members.map((m) => el('option', { text: m.email, attrs: { value: String(m.id) } })),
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
        return el('div', {}, [
          el('span', { class: 'block text-sm font-medium', text: es.admin.manager }),
          select,
          ...(members.length === 0
            ? [el('p', { class: 'mt-1 text-xs text-muted', text: es.admin.noMembers })]
            : []),
        ]);
      };

      const card = (d: Department): HTMLElement =>
        el('li', { class: `${cardClass} space-y-3` }, [
          el('div', { class: 'flex items-start gap-3' }, [
            el('span', { class: 'rounded-xl bg-subtle p-2 text-accent' }, [
              icon('department', 'size-5'),
            ]),
            el('div', { class: 'min-w-0 flex-1' }, [
              el('h2', { class: 'font-semibold', text: d.name }),
              el(
                'p',
                {
                  class: 'flex items-center gap-1 text-sm text-muted',
                },
                [
                  icon('users'),
                  `${d.memberCount} ${d.memberCount === 1 ? es.admin.memberCount : es.admin.membersCount}`,
                ],
              ),
            ]),
            ...(d.managerId === null
              ? [
                  el('span', {
                    class: 'rounded bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-warning',
                    text: es.admin.noManager,
                  }),
                ]
              : []),
          ]),
          managerSelect(d),
        ]);

      const list =
        departments.length === 0
          ? emptyState(es.admin.empty)
          : el('ul', { class: 'grid gap-4 sm:grid-cols-2' }, departments.map(card));

      const name = el('input', {
        class: inputClass,
        attrs: { id: 'newDepartment', type: 'text', maxlength: '100' },
      });
      const create = button(es.common.create, { type: 'submit', icon: 'add' });
      const form = el('form', { class: `${cardClass} space-y-3`, attrs: { novalidate: '' } }, [
        el('h2', { class: 'text-lg font-medium', text: es.admin.newDepartmentTitle }),
        el('div', { class: 'flex flex-wrap items-end gap-3' }, [
          el('div', { class: 'min-w-56 flex-1' }, [
            el('label', {
              class: 'block text-sm font-medium',
              text: es.admin.newDepartment,
              attrs: { for: 'newDepartment' },
            }),
            name,
          ]),
          create,
        ]),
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
      target.append(el('div', { class: 'space-y-4' }, [form, list]));
    });
  };
}
