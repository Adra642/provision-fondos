import { type ParameterView, parameterListSchema, parameterSchema } from '@provision/shared';
import type { ApiClient } from '../../api/client';
import { loadInto } from '../../components/async';
import { actionErrorText } from '../../components/messages';
import { renderTable } from '../../components/table';
import { showToast } from '../../components/toast';
import { buttonClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';
import { errorBox } from '../auth-form';

const labels: Record<string, string> = es.parameters.labels;

/** System parameters: limits, deadlines and accounting accounts. */
export function adminParametersView(api: ApiClient): View {
  return (container) => {
    const error = errorBox();
    const body = el('div');
    container.append(
      el('main', { class: 'mx-auto max-w-3xl space-y-4 p-6' }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.parameters.title }),
        el('p', { class: 'text-sm text-muted', text: es.parameters.help }),
        error,
        body,
      ]),
    );
    return loadInto(
      body,
      () => api.get('/parameters', parameterListSchema),
      (target, rows, reload) => {
        target.append(
          renderTable(
            [
              { header: es.parameters.key, cell: (r: ParameterView) => labels[r.key] ?? r.key },
              {
                header: es.parameters.value,
                cell: (r) => {
                  const input = el('input', {
                    class: 'rounded border px-2 py-1',
                    attrs: { type: 'text', 'aria-label': labels[r.key] ?? r.key },
                  });
                  input.value = r.value;
                  return input;
                },
              },
              {
                header: es.common.actions,
                cell: (r) => {
                  const button = el('button', {
                    class: buttonClass({ size: 'sm' }),
                    text: es.common.save,
                    attrs: { type: 'button' },
                  });
                  button.addEventListener('click', () => {
                    const value = button.closest('tr')?.querySelector('input')?.value ?? r.value;
                    error.textContent = '';
                    api.put(`/parameters/${r.key}`, parameterSchema, { value }).then(
                      () => {
                        showToast(es.admin.saved);
                        reload();
                      },
                      (failure: unknown) => {
                        error.textContent = actionErrorText(failure);
                      },
                    );
                  });
                  return button;
                },
              },
            ],
            rows,
            es.admin.empty,
          ),
        );
      },
    );
  };
}
