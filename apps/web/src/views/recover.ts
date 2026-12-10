import { type CredentialsProblem, credentialsSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { button, linkClass, screenClass, setBusy } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { errorBox, fieldRow, showError } from './auth-form';

/** Asks for the email and sends the link. The answer never reveals whether it has an account. */
export function recoverView(auth: AuthService): View {
  return (container) => {
    const email = fieldRow({
      id: 'email',
      label: es.login.email,
      type: 'email',
      autocomplete: 'email',
    });
    const error = errorBox();
    const info = el('p', { class: 'text-sm text-success', attrs: { role: 'status' } });
    const submit = button(es.recover.submit, { type: 'submit', icon: 'send', block: true });
    const form = el('form', { class: 'space-y-4', attrs: { novalidate: '' } }, [
      email.row,
      error,
      info,
      submit,
    ]);

    const send = async (address: string): Promise<void> => {
      setBusy(submit, true);
      try {
        const result = await auth.requestPasswordReset(address);
        if (result.ok) info.textContent = es.recover.sent;
        else showError(error, es.authErrors[result.error]);
      } catch {
        showError(error, es.authErrors.unknown);
      } finally {
        setBusy(submit, false);
      }
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      showError(error, '');
      info.textContent = '';
      const parsed = credentialsSchema.shape.email.safeParse(email.input.value);
      if (!parsed.success) {
        showError(error, es.validation[parsed.error.issues[0]?.message as CredentialsProblem]);
        return;
      }
      void send(parsed.data);
    });

    container.append(
      el('main', { class: screenClass }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.recover.title }),
        el('p', { class: 'text-sm text-muted', text: es.recover.help }),
        form,
        el('p', { class: 'text-sm' }, [
          el('a', { class: linkClass, text: es.recover.back, attrs: { href: '/login' } }),
        ]),
      ]),
    );
    return undefined;
  };
}
