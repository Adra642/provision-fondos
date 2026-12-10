import { API_URL } from './env';
import { button, callApi, createRequest, expect, test, USERS } from './support';

test('screens of other roles are closed in the interface', async ({ as }) => {
  const requester = await as(USERS.requester);
  await expect(requester.getByRole('link', { name: 'Administración' })).toHaveCount(0);
  await requester.goto('/admin/usuarios');
  await expect(requester.getByRole('heading', { name: 'Sin acceso' })).toBeVisible();
});

test("another person's request is not readable", async ({ as }) => {
  const { id } = await createRequest();
  const other = await as(USERS.otherRequester);
  await other.goto(`/solicitudes/${id}`);
  await expect(other.getByText('No encontrado o no tienes acceso.')).toBeVisible();
  await expect(button(other, 'Anular')).toHaveCount(0);
});

test('the API refuses what the interface hides', async () => {
  const { id } = await createRequest();

  expect((await fetch(`${API_URL}/requests`)).status).toBe(401);
  expect((await callApi(USERS.requester, 'GET', '/users')).status).toBe(403);
  expect((await callApi(USERS.requester, 'POST', `/requests/${id}/approve`)).status).toBe(403);
  expect((await callApi(USERS.manager, 'POST', '/requests', {})).status).toBe(403);
  expect((await callApi(USERS.treasury, 'POST', `/requests/${id}/authorize`)).status).toBe(403);
  // Out of scope is answered as missing, so ids reveal nothing.
  expect((await callApi(USERS.treasury, 'POST', `/requests/${id}/deliver`)).status).toBe(404);
  // Right role and scope, wrong state: the second approval conflicts.
  expect((await callApi(USERS.manager, 'POST', `/requests/${id}/approve`)).status).toBe(200);
  expect((await callApi(USERS.manager, 'POST', `/requests/${id}/approve`)).status).toBe(409);
});
