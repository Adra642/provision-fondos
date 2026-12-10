import { FAKE_SUPABASE_URL, PASSWORD } from './env';
import { button, expect, submitLogin, tableRow, test, USERS } from './support';

test('a new account confirms its email, waits for signup and gets in once it has a department', async ({
  page,
  as,
}) => {
  const email = `nuevo-${Date.now()}@fondos.test`;

  await page.goto('/registro');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña (mínimo 8 caracteres)', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Repite la contraseña', { exact: true }).fill(PASSWORD);
  await button(page, 'Registrarme').click();
  await expect(page.getByRole('status')).toContainText('confirmar tu cuenta');

  await submitLogin(page, email, PASSWORD);
  await expect(page.getByRole('alert')).toHaveText('Debes confirmar tu correo antes de entrar.');

  await fetch(`${FAKE_SUPABASE_URL}/test/confirm`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  await submitLogin(page, email, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Pendiente de alta' })).toBeVisible();

  const admin = await as(USERS.admin);
  await admin.goto('/admin/usuarios');
  await admin.getByLabel(`Departamento ${email}`).selectOption({ label: 'COMERCIAL' });
  await tableRow(admin, email).getByRole('button', { name: 'Guardar' }).click();
  await expect(admin.getByText('Cambios guardados.')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText('Departamento: COMERCIAL')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveText(['Usuario General']);
});

test('a wrong password is refused and signing out closes the session', async ({ page }) => {
  await submitLogin(page, USERS.requester, 'otra-contraseña');
  await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos.');

  await submitLogin(page, USERS.requester, PASSWORD);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/solicitudes');
  await expect(page).toHaveURL(/\/login$/);
});
