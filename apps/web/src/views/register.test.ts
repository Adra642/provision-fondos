import { fireEvent, getByLabelText, getByRole } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { FakeAuth, mountContainer, settle } from '../test/fakes';
import { registerView } from './register';

let container: HTMLElement;
let auth: FakeAuth;

beforeEach(() => {
  auth = new FakeAuth();
  container = mountContainer();
  registerView(auth)(container, { path: '/registro', params: {}, navigate: () => {} });
});

const fill = (email: string, password: string, confirm: string) => {
  fireEvent.input(getByLabelText(container, es.register.email), { target: { value: email } });
  fireEvent.input(getByLabelText(container, es.register.password), { target: { value: password } });
  fireEvent.input(getByLabelText(container, es.register.confirm), { target: { value: confirm } });
  fireEvent.click(getByRole(container, 'button', { name: es.register.submit }));
};

describe('register view', () => {
  it('rejects short passwords and mismatched confirmation without calling the provider', () => {
    fill('a@b.co', 'corta', 'corta');
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.passwordShort);
    fill('a@b.co', 'suficiente1', 'distinta12');
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.passwordMismatch);
    expect(auth.calls).toEqual([]);
  });

  it('rejects an invalid email', () => {
    fill('correo-invalido', 'suficiente1', 'suficiente1');
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.emailRequired);
    expect(auth.calls).toEqual([]);
  });

  it('rejects spaces in the email and around the password', () => {
    fill(' a@b.co', 'suficiente1', 'suficiente1');
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.emailSpaces);
    fill('a@b.co', '          ', '          ');
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.passwordSpaces);
    expect(auth.calls).toEqual([]);
  });

  it('asks the person to confirm their email after signing up', async () => {
    auth.nextResult = { ok: true, needsConfirmation: true };
    fill('a@b.co', 'suficiente1', 'suficiente1');
    await settle();
    expect(auth.calls).toEqual(['signup:a@b.co:suficiente1']);
    expect(getByRole(container, 'status').textContent).toBe(es.register.checkEmail);
  });

  it('shows the error when the email already exists', async () => {
    auth.nextResult = { ok: false, error: 'already_registered' };
    fill('a@b.co', 'suficiente1', 'suficiente1');
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.authErrors.already_registered);
  });
});
