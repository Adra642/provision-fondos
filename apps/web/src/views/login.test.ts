import { fireEvent, getByLabelText, getByRole, getByText } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { FakeAuth, settle } from '../test/fakes';
import { loginView } from './login';

let container: HTMLElement;
let auth: FakeAuth;

beforeEach(() => {
  auth = new FakeAuth();
  container = document.createElement('div');
  document.body.replaceChildren(container);
  loginView(auth)(container, { path: '/login', params: {}, navigate: () => {} });
});

const fill = (email: string, password: string) => {
  fireEvent.input(getByLabelText(container, es.login.email), { target: { value: email } });
  fireEvent.input(getByLabelText(container, es.login.password), { target: { value: password } });
};
const submit = () => fireEvent.click(getByRole(container, 'button', { name: es.login.submit }));

describe('login view', () => {
  it('asks for a valid email before calling the provider', () => {
    fill('no-es-correo', 'secreto');
    submit();
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.emailRequired);
    expect(auth.calls).toEqual([]);
  });

  it('asks for the password', () => {
    fill('a@b.co', '');
    submit();
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.passwordRequired);
  });

  it.each([
    ['  a@b.co ', 'secreto', es.validation.emailSpaces],
    ['a @b.co', 'secreto', es.validation.emailSpaces],
    ['a@b.co', '    ', es.validation.passwordSpaces],
    ['a@b.co', ' secreto', es.validation.passwordSpaces],
    ['a@b.co', 'secreto ', es.validation.passwordSpaces],
  ])('rejects spaces in "%s" / "%s"', (email, password, message) => {
    fill(email, password);
    submit();
    expect(getByRole(container, 'alert').textContent).toBe(message);
    expect(auth.calls).toEqual([]);
  });

  it('shows and hides the password', () => {
    const input = getByLabelText(container, es.login.password) as HTMLInputElement;
    fireEvent.click(getByRole(container, 'button', { name: es.password.showLabel }));
    expect(input.type).toBe('text');
    fireEvent.click(getByRole(container, 'button', { name: es.password.hideLabel }));
    expect(input.type).toBe('password');
  });

  it('signs in with the email and password', async () => {
    fill('a@b.co', 'secreto');
    submit();
    await settle();
    expect(auth.calls).toEqual(['password:a@b.co:secreto']);
  });

  it('shows a translated message when the credentials are wrong', async () => {
    auth.nextResult = { ok: false, error: 'invalid_credentials' };
    fill('a@b.co', 'mala');
    submit();
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.authErrors.invalid_credentials);
  });

  it('starts the Google and GitHub flows', async () => {
    fireEvent.click(getByText(container, es.login.google));
    fireEvent.click(getByText(container, es.login.github));
    await settle();
    expect(auth.calls).toEqual(['oauth:google', 'oauth:github']);
  });

  it('never renders the typed email as markup', async () => {
    auth.nextResult = { ok: false, error: 'unknown' };
    fill('<img src=x onerror=alert(1)>@b.co', 'x');
    submit();
    await settle();
    expect(container.querySelector('img')).toBeNull();
  });
});
