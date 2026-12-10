import { credentialsSchema } from '@provision/shared';
import type { AuthService } from '../auth/auth';
import { errorBox, showError } from '../components/feedback';
import { form } from '../components/form';
import { linkLine, screen, statusLine } from '../components/screen';
import { button } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { attempt, fieldRow, validationText } from './auth-form';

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
    const info = statusLine();
    const submit = button(es.recover.submit, { type: 'submit', icon: 'send', block: true });

    const send = (): void => {
      showError(error, '');
      info.textContent = '';
      const parsed = credentialsSchema.shape.email.safeParse(email.input.value);
      if (!parsed.success) {
        showError(error, validationText(parsed.error));
        return;
      }
      void attempt(
        submit,
        () => auth.requestPasswordReset(parsed.data),
        (result) => {
          if (result.ok) info.textContent = es.recover.sent;
          else showError(error, es.authErrors[result.error]);
        },
      );
    };

    container.append(
      screen(es.recover.title, [
        el('p', { class: 'text-sm text-muted', text: es.recover.help }),
        form('space-y-4', [email.row, error, info, submit], send),
        linkLine(es.recover.back, '/login'),
      ]),
    );
    return undefined;
  };
}
