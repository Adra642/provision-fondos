import { API_URL } from './env';
import { button, createRequest, expect, test, USERS } from './support';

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

// Which role may do what is covered by the API tests; this checks the running server is closed.
test('the API refuses a call without a session', async () => {
  expect((await fetch(`${API_URL}/requests`)).status).toBe(401);
});
