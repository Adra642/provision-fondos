import { FAKE_SUPABASE_URL, PASSWORD } from './env';
import { button, expect, setPassword, submitLogin, test, USERS } from './support';

// Other tests sign in with the seeded password.
test.afterEach(() => setPassword(USERS.otherRequester, PASSWORD));

test('a person who forgot their password chooses a new one from the emailed link', async ({
  page,
}) => {
  const chosen = 'Recuperada-1234';
  const signOut = async () => {
    await button(page, 'Cerrar sesión').click();
    await expect(page).toHaveURL(/\/login$/);
  };
  const recover = async (password: string) => {
    await page.goto('/login');
    await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click();
    await page.getByLabel('Correo electrónico').fill(USERS.otherRequester);
    await button(page, 'Enviar enlace').click();
    await expect(page.getByRole('status')).toContainText('recibirás un enlace');

    const response = await fetch(`${FAKE_SUPABASE_URL}/test/recovery-link`, {
      method: 'POST',
      body: JSON.stringify({ email: USERS.otherRequester }),
    });
    await page.goto(((await response.json()) as { link: string }).link);
    await page.getByLabel('Nueva contraseña (mínimo 8 caracteres)').fill(password);
    await page.getByLabel('Repite la nueva contraseña').fill(password);
    await button(page, 'Guardar contraseña').click();
    await expect(page.getByText('Contraseña cambiada.')).toBeVisible();
    await signOut();
  };

  await recover(chosen);
  await submitLogin(page, USERS.otherRequester, PASSWORD);
  await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos.');
  await submitLogin(page, USERS.otherRequester, chosen);
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  await signOut();
});
