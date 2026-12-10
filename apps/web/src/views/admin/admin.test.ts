import { fireEvent, getByLabelText, getByRole, getByText } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { createRecordingApi, settle } from '../../test/fakes';
import { adminBudgetsView } from './budgets';
import { adminDepartmentsView } from './departments';
import { adminUsersView } from './users';

let container: HTMLElement;
const context = { path: '/', params: {}, navigate: () => {} };

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
});

const user = (overrides: Record<string, unknown> = {}) => ({
  id: 5,
  email: 'nuevo@fondos.test',
  firstName: null,
  lastName1: null,
  lastName2: null,
  documentType: null,
  documentNumber: null,
  departmentId: null,
  departmentName: null,
  isAdmin: false,
  status: 0,
  managesDepartment: false,
  hasAccess: true,
  ...overrides,
});
const department = { id: 3, name: 'COMERCIAL', managerId: null, managerName: null, memberCount: 1 };

describe('admin users', () => {
  it('assigns a department to a pending person with a PATCH', async () => {
    const { api, calls } = createRecordingApi((call) => {
      if (call.path === '/users' && call.method === 'GET') return { status: 200, body: [user()] };
      if (call.path === '/departments') return { status: 200, body: [department] };
      return { status: 200, body: user({ departmentId: 3 }) };
    });
    adminUsersView(api)(container, context);
    await settle();
    fireEvent.change(getByLabelText(container, `${es.admin.department} nuevo@fondos.test`), {
      target: { value: '3' },
    });
    fireEvent.click(getByRole(container, 'button', { name: es.common.save }));
    await settle();
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: '/users/5',
      body: { departmentId: 3, isAdmin: false, status: 0 },
    });
    expect(document.getElementById('toasts')?.textContent).toContain(es.admin.saved);
  });

  it('shows the translated rule when the API refuses the change', async () => {
    const { api } = createRecordingApi((call) => {
      if (call.method === 'PATCH')
        return {
          status: 422,
          body: { statusCode: 422, error: 'x', message: 'Reassign the department manager first' },
        };
      if (call.path === '/users') return { status: 200, body: [user({ managesDepartment: true })] };
      return { status: 200, body: [department] };
    });
    adminUsersView(api)(container, context);
    await settle();
    fireEvent.click(getByRole(container, 'button', { name: es.common.save }));
    await settle();
    expect(getByRole(container, 'alert').textContent).toContain(es.errors.rules.reassignManager);
  });

  it('re-hires a person', async () => {
    const { api, calls } = createRecordingApi((call) => {
      if (call.method === 'POST') return { status: 200, body: user({ id: 6 }) };
      if (call.path === '/users') return { status: 200, body: [user()] };
      return { status: 200, body: [department] };
    });
    adminUsersView(api)(container, context);
    await settle();
    fireEvent.click(getByRole(container, 'button', { name: es.admin.rehire }));
    await settle();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/users/5/rehire')).toBe(true);
  });
});

describe('admin departments', () => {
  it('offers only active members as manager and saves the choice', async () => {
    const { api, calls } = createRecordingApi((call) => {
      if (call.path === '/departments' && call.method === 'GET')
        return { status: 200, body: [department] };
      if (call.path === '/users') {
        return {
          status: 200,
          body: [
            user({ id: 8, email: 'jefa@fondos.test', departmentId: 3 }),
            user({ id: 9, email: 'fuera@fondos.test', departmentId: 4 }),
          ],
        };
      }
      return { status: 200, body: department };
    });
    adminDepartmentsView(api)(container, context);
    await settle();
    const select = getByLabelText(container, `${es.admin.manager} COMERCIAL`) as HTMLSelectElement;
    expect([...select.options].map((o) => o.text)).toEqual([
      es.admin.noManager,
      'jefa@fondos.test',
    ]);
    fireEvent.change(select, { target: { value: '8' } });
    await settle();
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: '/departments/3',
      body: { managerId: 8 },
    });
  });

  it('creates a department and shows the duplicate error', async () => {
    const { api, calls } = createRecordingApi((call) => {
      if (call.method === 'POST')
        return { status: 409, body: { statusCode: 409, error: 'x', message: 'exists' } };
      if (call.path === '/departments') return { status: 200, body: [department] };
      return { status: 200, body: [] };
    });
    adminDepartmentsView(api)(container, context);
    await settle();
    fireEvent.input(getByLabelText(container, es.admin.newDepartment), {
      target: { value: 'COMERCIAL' },
    });
    fireEvent.click(getByRole(container, 'button', { name: es.common.create }));
    await settle();
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ name: 'COMERCIAL' });
    expect(getByRole(container, 'alert').textContent).toBe(es.errors.conflict);
  });
});

describe('admin budgets', () => {
  const row = {
    period: 2026,
    departmentId: 3,
    departmentName: 'COMERCIAL',
    breakdownId: 1,
    breakdownName: 'Gastos de viaje',
    lineId: 1,
    lineName: 'Transporte',
    allocated: '5000.00',
    extension: '0.00',
    used: '100.00',
    available: '4900.00',
    periodStatus: 0,
  };

  const departments = [
    { id: 3, name: 'COMERCIAL', managerId: null, managerName: null, memberCount: 2 },
  ];
  const respond = (call: { method: string; path: string }) =>
    call.method === 'GET'
      ? { status: 200, body: call.path === '/departments' ? departments : [row] }
      : { status: 204 };

  /** Chooses the department and presses the load button. */
  const query = async () => {
    await settle();
    fireEvent.change(getByLabelText(container, es.admin.department), { target: { value: '3' } });
    fireEvent.click(getByRole(container, 'button', { name: es.admin.load }));
    await settle();
  };

  it('loads nothing until year and department are chosen and the button is pressed', async () => {
    const { api, calls } = createRecordingApi(respond);
    adminBudgetsView(api, () => true)(container, context);
    await settle();
    fireEvent.click(getByRole(container, 'button', { name: es.admin.load }));
    await settle();
    expect(calls.map((c) => c.path)).toEqual(['/departments']);
    expect(container.querySelector('table')).toBeNull();
    await query();
    expect(calls.at(-1)?.path).toBe(`/budgets?period=${new Date().getFullYear()}&departmentId=3`);
  });

  it('saves edited amounts as decimal strings', async () => {
    const { api, calls } = createRecordingApi(respond);
    adminBudgetsView(api, () => true)(container, context);
    await query();
    fireEvent.input(getByLabelText(container, 'extension COMERCIAL Transporte'), {
      target: { value: '250.50' },
    });
    fireEvent.click(getByRole(container, 'button', { name: es.common.save }));
    await settle();
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({
      period: 2026,
      departmentId: 3,
      breakdownId: 1,
      lineId: 1,
      allocated: '5000.00',
      extension: '250.50',
    });
  });

  it('is read-only without edit permission', async () => {
    const { api } = createRecordingApi(respond);
    adminBudgetsView(api, () => false)(container, context);
    await query();
    expect(container.querySelectorAll('table input')).toHaveLength(0);
    expect(getByText(container, /4\.?900,00/)).toBeTruthy();
  });
});
