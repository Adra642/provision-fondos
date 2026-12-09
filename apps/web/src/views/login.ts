import { type CredentialsProblem, credentialsSchema } from '@provision/shared';
import type { AuthResult, AuthService, OAuthProvider } from '../auth/auth';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import {
  cardClass,
  errorBox,
  fieldRow,
  linkClass,
  primaryButton,
  secondaryButton,
} from './auth-form';

/** Login screen: email and password, Google and GitHub. On success the session store redirects. */
export function loginView(auth: AuthService): View {
  return (container) => {
    const email = fieldRow({
      id: 'email',
      label: es.login.email,
      type: 'email',
      autocomplete: 'email',
    });
    const password = fieldRow({
      id: 'password',
      label: es.login.password,
      type: 'password',
      autocomplete: 'current-password',
    });
    const error = errorBox();
    const submit = el('button', {
      class: primaryButton,
      text: es.login.submit,
      attrs: { type: 'submit' },
    });
    const form = el('form', { class: 'space-y-4', attrs: { novalidate: '' } }, [
      email.row,
      password.row,
      error,
      submit,
    ]);

    const show = (result: AuthResult): void => {
      error.textContent = result.ok ? '' : es.authErrors[result.error];
    };

    const run = async (action: () => Promise<AuthResult>): Promise<void> => {
      submit.disabled = true;
      try {
        show(await action());
      } finally {
        submit.disabled = false;
      }
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const parsed = credentialsSchema.safeParse({
        email: email.input.value,
        password: password.input.value,
      });
      if (!parsed.success) {
        error.textContent = es.validation[parsed.error.issues[0]?.message as CredentialsProblem];
        return;
      }
      void run(() => auth.signInWithPassword(parsed.data.email, parsed.data.password));
    });

    const oauthButton = (provider: OAuthProvider, text: string) => {
      const button = el('button', { class: secondaryButton, text, attrs: { type: 'button' } });
      button.addEventListener('click', () => void run(() => auth.signInWithOAuth(provider)));
      return button;
    };

    container.append(
      el('main', { class: cardClass }, [
        el('h1', { class: 'text-2xl font-semibold', text: es.login.title }),
        form,
        el('p', { class: 'text-center text-sm text-slate-500', text: es.login.or }),
        oauthButton('google', es.login.google),
        oauthButton('github', es.login.github),
        el('p', { class: 'text-sm' }, [
          `${es.login.noAccount} `,
          el('a', { class: linkClass, text: es.login.registerLink, attrs: { href: '/registro' } }),
        ]),
      ]),
    );
    return undefined;
  };
}
