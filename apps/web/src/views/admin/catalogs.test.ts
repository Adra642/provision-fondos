import { fireEvent, getAllByRole, getByLabelText, getByRole } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { createRecordingApi, settle } from '../../test/fakes';
import { adminCatalogsView } from './catalogs';
import { adminParametersView } from './parameters';

let container: HTMLElement;
const context = { path: '/', params: {}, navigate: () => {} };

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

const documentTypes = [
  { id: 1, name: 'Factura', hasVat: true, isRefund: false, inUse: true },
  { id: 4, name: 'Nuevo', hasVat: false, isRefund: false, inUse: false },
];
const expenseTypes = [
  { id: 1, name: 'Transporte', accountCode: '6240', defaultDescription: 'Viaje', active: true },
];

describe('admin catalogs', () => {
  const open = async (
    extra?: (call: {
      method: string;
      path: string;
    }) => { status: number; body?: unknown } | undefined,
  ) => {
    const recorder = createRecordingApi((call) => {
      const custom = extra?.(call);
      if (custom) return custom;
      if (call.method === 'GET' && call.path === '/document-types')
        return { status: 200, body: documentTypes };
      if (call.method === 'GET' && call.path === '/expense-types')
        return { status: 200, body: expenseTypes };
      return { status: 200, body: documentTypes[1] };
    });
    adminCatalogsView(recorder.api)(container, context);
    await settle();
    return recorder;
  };

  it('locks VAT and refund for a document type in use but not for a free one', async () => {
    await open();
    expect(
      (getByLabelText(container, `${es.catalogs.hasVat} Factura`) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (getByLabelText(container, `${es.catalogs.isRefund} Factura`) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (getByLabelText(container, `${es.catalogs.hasVat} Nuevo`) as HTMLInputElement).disabled,
    ).toBe(false);
  });

  it('saves a document type with PATCH', async () => {
    const { calls } = await open();
    fireEvent.click(getByLabelText(container, `${es.catalogs.isRefund} Nuevo`));
    fireEvent.click(getAllByRole(container, 'button', { name: es.common.save })[1] as HTMLElement);
    await settle();
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: '/document-types/4',
      body: { name: 'Nuevo', hasVat: false, isRefund: true },
    });
  });

  it('adds a document type with POST', async () => {
    const { calls } = await open();
    fireEvent.input(getByLabelText(container, es.catalogs.newDocumentType), {
      target: { value: 'Ticket' },
    });
    fireEvent.click(getAllByRole(container, 'button', { name: es.catalogs.add })[0] as HTMLElement);
    await settle();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/document-types',
      body: { name: 'Ticket', hasVat: false, isRefund: false },
    });
  });

  it('deactivates an expense type and clears an empty description', async () => {
    const { calls } = await open();
    fireEvent.click(getByLabelText(container, `${es.catalogs.active} Transporte`));
    fireEvent.input(getByLabelText(container, `${es.catalogs.defaultDescription} Transporte`), {
      target: { value: '' },
    });
    const saves = getAllByRole(container, 'button', { name: es.common.save });
    fireEvent.click(saves[saves.length - 1] as HTMLElement);
    await settle();
    expect(calls.find((c) => c.method === 'PATCH' && c.path === '/expense-types/1')).toMatchObject({
      body: { name: 'Transporte', accountCode: '6240', defaultDescription: '', active: false },
    });
  });

  it('checks the account code before sending a new expense type', async () => {
    const { calls } = await open();
    fireEvent.input(getByLabelText(container, es.catalogs.newExpenseType), {
      target: { value: 'Parking' },
    });
    fireEvent.input(getByLabelText(container, es.catalogs.accountCode), {
      target: { value: '12' },
    });
    fireEvent.click(getAllByRole(container, 'button', { name: es.catalogs.add })[1] as HTMLElement);
    await settle();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(container.textContent).toContain(es.catalogs.accountHelp);
  });

  it('shows the rule message when the API refuses a change', async () => {
    await open((call) =>
      call.method === 'PATCH'
        ? {
            status: 422,
            body: {
              statusCode: 422,
              error: 'x',
              message: 'The document type is in use: only its name can change',
            },
          }
        : undefined,
    );
    fireEvent.click(getAllByRole(container, 'button', { name: es.common.save })[1] as HTMLElement);
    await settle();
    expect(getAllByRole(container, 'alert')[0]?.textContent).toContain(es.errors.rules.typeInUse);
  });
});

describe('admin parameters', () => {
  const parameters = [
    { key: 'limite_diferencia', value: '100' },
    { key: 'cuenta_anticipo', value: '4070' },
  ];

  it('shows readable names and saves a value with PUT', async () => {
    const { api, calls } = createRecordingApi((call) =>
      call.method === 'GET'
        ? { status: 200, body: parameters }
        : { status: 200, body: parameters[0] },
    );
    adminParametersView(api)(container, context);
    await settle();
    const input = getByLabelText(container, es.parameters.labels.limite_diferencia);
    fireEvent.input(input, { target: { value: '150' } });
    fireEvent.click(getAllByRole(container, 'button', { name: es.common.save })[0] as HTMLElement);
    await settle();
    expect(calls.find((c) => c.method === 'PUT')).toMatchObject({
      path: '/parameters/limite_diferencia',
      body: { value: '150' },
    });
  });

  it('shows the validation error from the API', async () => {
    const { api } = createRecordingApi((call) =>
      call.method === 'GET'
        ? { status: 200, body: parameters }
        : {
            status: 422,
            body: {
              statusCode: 422,
              error: 'x',
              message: 'Invalid value for limite_diferencia: x',
            },
          },
    );
    adminParametersView(api)(container, context);
    await settle();
    fireEvent.click(getAllByRole(container, 'button', { name: es.common.save })[0] as HTMLElement);
    await settle();
    expect(getByRole(container, 'alert').textContent).toContain(es.errors.rules.parameterInvalid);
  });
});
