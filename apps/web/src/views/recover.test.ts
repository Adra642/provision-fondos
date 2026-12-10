import { fireEvent, getByLabelText, getByRole, queryByLabelText } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { es } from '../i18n/es';
import { FakeAuth, mountContainer, settle } from '../test/fakes';
import { newPasswordView } from './new-password';
import { recoverView } from './recover';

let container: HTMLElement;
let auth: FakeAuth;
const navigate = vi.fn();
const context = { path: '/', params: {}, navigate };

beforeEach(() => {
  auth = new FakeAuth();
  navigate.mockClear();
  container = mountContainer();
});

const type = (label: string, value: string) =>
  fireEvent.input(getByLabelText(container, label), { target: { value } });
const press = (name: string) => fireEvent.click(getByRole(container, 'button', { name }));

describe('forgot password', () => {
  it('asks for the link and answers the same whatever the account', async () => {
    recoverView(auth)(container, context);
    type(es.login.email, 'a@b.co');
    press(es.recover.submit);
    await settle();
    expect(auth.calls).toEqual(['reset:a@b.co']);
    expect(getByRole(container, 'status').textContent).toBe(es.recover.sent);
  });

  it('says why when the link cannot be requested', async () => {
    auth.nextResult = { ok: false, error: 'unknown' };
    recoverView(auth)(container, context);
    type(es.login.email, 'a@b.co');
    press(es.recover.submit);
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.authErrors.unknown);
    expect(getByRole(container, 'status').textContent).toBe('');
  });

  it('does not send anything for an invalid email', () => {
    recoverView(auth)(container, context);
    type(es.login.email, 'nada');
    press(es.recover.submit);
    expect(auth.calls).toEqual([]);
    expect(getByRole(container, 'alert').textContent).toBe(es.validation.emailRequired);
  });

  it('says so when the link is no longer valid', async () => {
    newPasswordView(auth)(container, context);
    await settle();
    expect(getByRole(container, 'alert').textContent).toBe(es.newPassword.invalidLink);
    expect(queryByLabelText(container, es.newPassword.password)).toBeNull();
  });

  it('saves a new password and goes home', async () => {
    auth.signedIn = true;
    newPasswordView(auth)(container, context);
    await settle();
    type(es.newPassword.password, 'Nueva-clave-1');
    type(es.newPassword.repeat, 'Nueva-clave-1');
    press(es.newPassword.submit);
    await settle();
    expect(auth.calls).toEqual(['password-change:Nueva-clave-1']);
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it.each([
    ['corta', 'corta', es.validation.passwordShort],
    ['Nueva-clave-1', 'Otra-clave-2', es.validation.passwordMismatch],
  ])('refuses "%s" / "%s"', async (password, repeat, message) => {
    auth.signedIn = true;
    newPasswordView(auth)(container, context);
    await settle();
    type(es.newPassword.password, password);
    type(es.newPassword.repeat, repeat);
    press(es.newPassword.submit);
    expect(getByRole(container, 'alert').textContent).toBe(message);
    expect(auth.calls).toEqual([]);
  });
});
