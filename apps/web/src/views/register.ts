import { type CredentialsProblem, credentialsSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { button, linkClass, screenClass, setBusy } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { errorBox, fieldRow, showError } from './auth-form';

/** Registration screen. Email confirmation stays on, so a new account first asks to confirm. */
export function registerView(auth: AuthService): View {
  return (container) => {
    const email = fieldRow({
      id: 'email',
      label: es.register.email,
      type: 'email',
      autocomplete: 'email',
    });
    const password = fieldRow({
      id: 'password',
      label: es.register.password,
      type: 'password',
      autocomplete: 'new-password',
    });
    const confirm = fieldRow({
      id: 'confirm',
      label: es.register.confirm,
      type: 'password',
      autocomplete: 'new-password',
    });
    const error = errorBox();
    const info = el('p', { class: 'text-sm text-success', attrs: { role: 'status' } });
    const submit = button(es.register.submit, { type: 'submit', icon: 'userPlus', block: true });
    const form = el('form', { class: 'space-y-4', attrs: { novalidate: '' } }, [
      email.row,
      password.row,
      confirm.row,
      error,
      info,
      submit,
    ]);

    const validate = (): string | null => {
      const parsed = credentialsSchema.safeParse({
        email: email.input.value,
        password: password.input.value,
      });
      if (!parsed.success) {
        return es.validation[parsed.error.issues[0]?.message as CredentialsProblem];
      }
      if (password.input.value.length < 8) return es.validation.passwordShort;
      if (password.input.value !== confirm.input.value) return es.validation.passwordMismatch;
      return null;
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      showError(error, '');
      info.textContent = '';
      const problem = validate();
      if (problem) {
        showError(error, problem);
        return;
      }
      setBusy(submit, true);
      void auth
        .signUp(email.input.value, password.input.value)
        .then((result) => {
          if (!result.ok) showError(error, es.authErrors[result.error]);
          else if (result.needsConfirmation) info.textContent = es.register.checkEmail;
        })
        .finally(() => {
          setBusy(submit, false);
        });
    });

    container.append(
      el('main', { class: screenClass }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.register.title }),
        form,
        el('p', { class: 'text-sm' }, [
          `${es.register.haveAccount} `,
          el('a', { class: linkClass, text: es.register.loginLink, attrs: { href: '/login' } }),
        ]),
      ]),
    );
    return undefined;
  };
}
