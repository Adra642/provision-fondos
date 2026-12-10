import { type ParameterView, parameterListSchema, parameterSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { runAction } from '../../components/action';
import { loadInto } from '../../components/async';
import { errorBox } from '../../components/feedback';
import { input } from '../../components/form';
import { page, pageTitle } from '../../components/page';
import { perRow, renderTable } from '../../components/table';
import { button, cellClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

const labels: Record<string, string> = es.parameters.labels;
const labelOf = (row: ParameterView): string => labels[row.key] ?? row.key;

/** System parameters: limits, deadlines and accounting accounts. */
export function adminParametersView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const body = el('div');
    container.append(
      page('max-w-3xl', [
        pageTitle(es.parameters.title, 'settings'),
        el('p', { class: 'text-sm text-muted', text: es.parameters.help }),
        error,
        body,
      ]),
    );
    return loadInto(
      body,
      () => api.get('/parameters', parameterListSchema),
      (target, rows, reload) => {
        const value = perRow((r: ParameterView) =>
          input({ 'aria-label': labelOf(r) }, r.value, cellClass),
        );
        const saveButton = (r: ParameterView): HTMLElement => {
          const save = button(es.common.save, { size: 'sm', icon: 'save' });
          save.addEventListener('click', () =>
            runAction({
              call: () =>
                api.put(`/parameters/${r.key}`, parameterSchema, { value: value(r).value }),
              error,
              busy: save,
              success: es.admin.saved,
              done: reload,
            }),
          );
          return save;
        };
        target.append(
          renderTable(
            [
              { header: es.parameters.key, cell: labelOf },
              { header: es.parameters.value, cell: value },
              { header: es.common.actions, cell: saveButton },
            ],
            rows,
            es.admin.empty,
          ),
        );
      },
    );
  };
}
