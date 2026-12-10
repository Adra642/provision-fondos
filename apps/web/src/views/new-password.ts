import { type NewPasswordProblem, newPasswordSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { showToast } from '../components/toast';
import { button, linkClass, screenClass, setBusy } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { errorBox, fieldRow, showError } from './auth-form';

const t = es.newPassword;

/**
 * Where the emailed link lands: the link signs the person in and here they choose a new
 * password. Without a session the link was wrong or has expired.
 */
export function newPasswordView(auth: AuthService): View {
  return (container, context) => {
    let disposed = false;
    const body = el('div', { class: 'space-y-4' });
    container.append(
      el('main', { class: screenClass }, [
        el('h1', { class: 'text-2xl font-semibold', text: t.title }),
        body,
      ]),
    );

    const expired = (): Node[] => [
      el('p', { class: 'text-danger', text: t.invalidLink, attrs: { role: 'alert' } }),
      el('a', { class: linkClass, text: t.again, attrs: { href: '/recuperar' } }),
    ];

    const form = (): HTMLElement => {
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
      const element = el('form', { class: 'space-y-4', attrs: { novalidate: '' } }, [
        password.row,
        repeat.row,
        error,
        submit,
      ]);
      const save = async (value: string): Promise<void> => {
        setBusy(submit, true);
        try {
          const result = await auth.updatePassword(value);
          if (!result.ok) {
            showError(error, es.authErrors[result.error]);
            return;
          }
          showToast(t.done);
          context.navigate('/');
        } catch {
          showError(error, es.authErrors.unknown);
        } finally {
          setBusy(submit, false);
        }
      };
      element.addEventListener('submit', (event) => {
        event.preventDefault();
        showError(error, '');
        const parsed = newPasswordSchema.safeParse(password.input.value);
        if (!parsed.success) {
          showError(error, es.validation[parsed.error.issues[0]?.message as NewPasswordProblem]);
          return;
        }
        if (parsed.data !== repeat.input.value) {
          showError(error, es.validation.passwordMismatch);
          return;
        }
        void save(parsed.data);
      });
      return element;
    };

    void auth.hasSession().then((signedIn) => {
      if (disposed) return;
      body.replaceChildren(...(signedIn ? [form()] : expired()));
    });
    return () => {
      disposed = true;
    };
  };
}
