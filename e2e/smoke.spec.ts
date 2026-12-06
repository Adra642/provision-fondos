import { expect, test } from '@playwright/test';

test('an anonymous visitor lands on the login screen', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByLabel('Correo electrónico')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible();
});

test('navigating between login and register does not reload the page', async ({ page }) => {
  await page.goto('/login');
  await page.evaluate(() => {
    (window as unknown as { marker: string }).marker = 'alive';
  });
  await page.getByRole('link', { name: 'Regístrate' }).click();
  await expect(page).toHaveURL(/\/registro$/);
  await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => (window as unknown as { marker?: string }).marker)).toBe(
    'alive',
  );
});

test('unknown paths show the not found screen', async ({ page }) => {
  await page.goto('/no-existe');
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
});

test('the register form validates before calling the server', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Correo electrónico').fill('correo-invalido');
  await page.getByRole('button', { name: 'Registrarme' }).click();
  await expect(page.getByRole('alert')).toHaveText('Escribe un correo electrónico válido.');
});
