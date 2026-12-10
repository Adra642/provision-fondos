import { newPasswordSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { errorBox, showError } from '../components/feedback';
import { form } from '../components/form';
import { linkLine, screen } from '../components/screen';
import { showToast } from '../components/toast';
import { button } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { attempt, fieldRow, validationText } from './auth-form';

const t = es.newPassword;

/**
 * Where the emailed link lands: the link signs the person in and here they choose a new
 * password. Without a session the link was wrong or has expired.
 */
export function newPasswordView(auth: AuthService): View {
  return (container, context) => {
    let disposed = false;
    const body = el('div', { class: 'space-y-4' });
    container.append(screen(t.title, [body]));

    const expired = (): Node[] => {
      const error = errorBox();
      showError(error, t.invalidLink);
      return [error, linkLine(t.again, '/recuperar')];
    };

    const passwordForm = (): HTMLElement => {
      const password = fieldRow({
        id: 'newPassword',
        label: t.password,
        type: 'password',
        autocomplete: 'new-password',
      });
      const repeat = fieldRow({
        id: 'repeatPassword',
        label: t.repeat,
        type: 'password',
        autocomplete: 'new-password',
      });
      const error = errorBox();
      const submit = button(t.submit, { type: 'submit', icon: 'save', block: true });
      const save = (): void => {
        showError(error, '');
        const parsed = newPasswordSchema.safeParse(password.input.value);
        if (!parsed.success) {
          showError(error, validationText(parsed.error));
          return;
        }
        if (parsed.data !== repeat.input.value) {
          showError(error, es.validation.passwordMismatch);
          return;
        }
        void attempt(
          submit,
          () => auth.updatePassword(parsed.data),
          (result) => {
            if (!result.ok) {
              showError(error, es.authErrors[result.error]);
              return;
            }
            showToast(t.done);
            context.navigate('/');
          },
        );
      };
      return form('space-y-4', [password.row, repeat.row, error, submit], save);
    };

    void auth.hasSession().then((signedIn) => {
      if (disposed) return;
      body.replaceChildren(...(signedIn ? [passwordForm()] : expired()));
    });
    return () => {
      disposed = true;
    };
  };
}
