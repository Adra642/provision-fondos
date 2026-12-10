import { credentialsSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { errorBox, showError } from '../components/feedback';
import { form } from '../components/form';
import { linkLine, screen, statusLine } from '../components/screen';
import { button } from '../components/ui';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { attempt, fieldRow, validationText } from './auth-form';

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
    const info = statusLine();
    const submit = button(es.register.submit, { type: 'submit', icon: 'userPlus', block: true });

    const validate = (): string | null => {
      const parsed = credentialsSchema.safeParse({
        email: email.input.value,
        password: password.input.value,
      });
      if (!parsed.success) return validationText(parsed.error);
      if (password.input.value.length < 8) return es.validation.passwordShort;
      if (password.input.value !== confirm.input.value) return es.validation.passwordMismatch;
      return null;
    };

    const register = (): void => {
      showError(error, '');
      info.textContent = '';
      const problem = validate();
      if (problem) {
        showError(error, problem);
        return;
      }
      void attempt(
        submit,
        () => auth.signUp(email.input.value, password.input.value),
        (result) => {
          if (!result.ok) showError(error, es.authErrors[result.error]);
          else if (result.needsConfirmation) info.textContent = es.register.checkEmail;
        },
      );
    };

    container.append(
      screen(es.register.title, [
        form('space-y-4', [email.row, password.row, confirm.row, error, info, submit], register),
        linkLine(es.register.loginLink, '/login', es.register.haveAccount),
      ]),
    );
    return undefined;
  };
}
