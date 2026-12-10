import { button, confirmed, createRequest, expect, fact, test, USERS } from './support';

test('the requester cancels a pending request and nothing else can be done to it', async ({
  as,
}) => {
  const { id } = await createRequest();
  const requester = await as(USERS.requester);
  await requester.goto(`/solicitudes/${id}`);
  await confirmed(requester, 'Anular');
  await expect(fact(requester, 'Estado')).toHaveText('Anulada');
  await expect(requester.getByRole('link', { name: 'Editar' })).toHaveCount(0);

  const manager = await as(USERS.manager);
  await manager.goto(`/solicitudes/${id}`);
  await expect(fact(manager, 'Estado')).toHaveText('Anulada');
  await expect(button(manager, 'Aprobar')).toHaveCount(0);
});
