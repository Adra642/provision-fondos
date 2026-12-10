/** Actors, locators and data helpers shared by the end-to-end specs. */
import { type Browser, test as base, expect, type Locator, type Page } from '@playwright/test';
import { API_URL, FAKE_SUPABASE_URL, PASSWORD } from './env';

/** Seeded accounts (apps/api/prisma/seed-core.ts). */
export const USERS = {
  treasury: 'tesoreria@fondos.test',
  control: 'control@fondos.test',
  manager: 'comercial@fondos.test',
  requester: 'usuario@fondos.test',
  otherRequester: 'usuario2@fondos.test',
  admin: 'admin@fondos.test',
} as const;

/** Today as the business sees it (Europe/Madrid), in the format of date inputs. */
export const today = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

export const uniqueTitle = (prefix: string): string =>
  `${prefix} ${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;

/** Fills the login form and presses the button; it does not wait for the outcome. */
export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function signedInPage(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await submitLogin(page, email, PASSWORD);
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  return page;
}

/** `as(email)` gives a signed-in page in its own browser context, one per person. */
export const test = base.extend<{ as: (email: string) => Promise<Page> }>({
  as: async ({ browser }, use) => {
    const pages = new Map<string, Page>();
    await use(async (email) => {
      const existing = pages.get(email);
      if (existing) return existing;
      const page = await signedInPage(browser, email);
      pages.set(email, page);
      return page;
    });
    for (const page of pages.values()) await page.context().close();
  },
});

export { expect };

/** Value shown next to a label in the facts list of a detail screen. */
export const fact = (page: Page, label: string): Locator =>
  page
    .locator('dl div')
    .filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .first()
    .locator('dd');

export const button = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true });

/** Presses an irreversible action and accepts its confirmation. */
export async function confirmed(page: Page, name: string): Promise<void> {
  await button(page, name).click();
  await button(page, 'Confirmar').click();
}

/** Row of a table that contains the text. */
export const tableRow = (page: Page, text: string): Locator =>
  page.getByRole('row').filter({ hasText: text });

const tokens = new Map<string, string>();

export async function accessToken(email: string): Promise<string> {
  const known = tokens.get(email);
  if (known) return known;
  const response = await fetch(`${FAKE_SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const { access_token } = (await response.json()) as { access_token: string };
  tokens.set(email, access_token);
  return access_token;
}

/** Puts an account's password back, through the provider's admin API. */
export async function setPassword(email: string, password: string): Promise<void> {
  const admin = `${FAKE_SUPABASE_URL}/auth/v1/admin/users`;
  const { users } = (await (await fetch(admin)).json()) as {
    users: { id: string; email: string }[];
  };
  const user = users.find((candidate) => candidate.email === email);
  const response = await fetch(`${admin}/${user?.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  expect(response.status, `reset the password of ${email}`).toBe(200);
}

/** Calls the API as a person; returns the status and the parsed body. */
export async function callApi<T = unknown>(
  email: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; data: T }> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken(email)}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, data: (text ? JSON.parse(text) : null) as T };
}

async function expectOk<T>(
  email: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const result = await callApi<T>(email, method, path, body);
  expect(result.status, `${method} ${path}`).toBeLessThan(300);
  return result.data;
}

/** A request created through the API, for tests whose subject is a later step. */
export async function createRequest(amount = '300'): Promise<{ id: number; title: string }> {
  const options = await expectOk<{ lines: { breakdownId: number; lineId: number }[] }>(
    USERS.requester,
    'GET',
    '/requests/options',
  );
  const [line] = options.lines;
  const title = uniqueTitle('Viaje');
  const request = await expectOk<{ id: number }>(USERS.requester, 'POST', '/requests', {
    title,
    description: 'Visita a un cliente',
    amount,
    breakdownId: line?.breakdownId,
    lineId: line?.lineId,
    neededDate: today(),
    spendDays: 5,
  });
  return { id: request.id, title };
}

/** A delivered request and its open settlement. */
export async function createSettlement(amount = '300') {
  const request = await createRequest(amount);
  const path = `/requests/${request.id}`;
  await expectOk(USERS.manager, 'POST', `${path}/approve`);
  await expectOk(USERS.control, 'POST', `${path}/authorize`);
  const delivered = await expectOk<{ settlementId: number }>(
    USERS.treasury,
    'POST',
    `${path}/deliver`,
  );
  return { title: request.title, requestId: request.id, settlementId: delivered.settlementId };
}

export async function addInvoice(settlementId: number, total: string): Promise<void> {
  const options = await expectOk<{ expenseTypes: { id: number }[] }>(
    USERS.requester,
    'GET',
    '/settlements/options',
  );
  await expectOk(USERS.requester, 'POST', `/settlements/${settlementId}/lines`, {
    documentTypeId: 1,
    documentNumber: 'F-001',
    documentDate: today(),
    totalAmount: total,
    vatAmount: '0',
    expenseTypeId: options.expenseTypes[0]?.id,
  });
}

/** Moves a settlement with one invoice up to Control de Gestión. */
export async function sendToControl(settlementId: number, total: string): Promise<void> {
  const path = `/settlements/${settlementId}`;
  await addInvoice(settlementId, total);
  await expectOk(USERS.requester, 'POST', `${path}/submit`);
  await expectOk(USERS.manager, 'POST', `${path}/approve`);
  await expectOk(USERS.manager, 'POST', `${path}/send`);
}

export async function setDifferenceLimit(value: string): Promise<void> {
  await expectOk(USERS.admin, 'PUT', '/parameters/limite_diferencia', { value });
}

/** Writes the mandatory observation and sends it, on a request or a settlement. */
export async function observe(page: Page, text: string): Promise<void> {
  await button(page, 'Observar').click();
  await page.getByLabel('Observación (obligatoria)').fill(text);
  await button(page, 'Enviar observación').click();
}
