import { type CredentialsProblem, credentialsSchema } from '@provision/shared';
import type { AuthResult, AuthService, OAuthProvider } from '../auth/auth';
import { githubLogo, googleLogo, icon } from '../components/icons';
import { button, linkClass, screenClass, setBusy } from '../components/ui';
import { el } from '../dom';
import { es } from '../i18n/es';
import type { View } from '../router/router';
import { errorBox, fieldRow } from './auth-form';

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
    const submit = button(es.login.submit, { type: 'submit', icon: 'login', block: true });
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
      setBusy(submit, true);
      try {
        show(await action());
      } finally {
        setBusy(submit, false);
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

    const oauthButton = (provider: OAuthProvider, text: string, logo: SVGElement) => {
      const control = button(text, { variant: 'secondary', block: true });
      control.prepend(logo);
      control.addEventListener('click', () => void run(() => auth.signInWithOAuth(provider)));
      return control;
    };

    container.append(
      el('main', { class: screenClass }, [
        el('div', { class: 'flex items-center gap-3' }, [
          el('span', { class: 'rounded-xl bg-accent p-2 text-on-accent' }, [
            icon('wallet', 'size-6'),
          ]),
          el('h1', { class: 'text-2xl font-semibold', text: es.login.title }),
        ]),
        form,
        el('p', { class: 'text-center text-sm text-muted', text: es.login.or }),
        oauthButton('google', es.login.google, googleLogo()),
        oauthButton('github', es.login.github, githubLogo()),
        el('p', { class: 'text-sm' }, [
          `${es.login.noAccount} `,
          el('a', { class: linkClass, text: es.login.registerLink, attrs: { href: '/registro' } }),
        ]),
      ]),
    );
    return undefined;
  };
}
