import {
  button,
  confirmed,
  createRequest,
  createSettlement,
  expect,
  fact,
  sendToControl,
  tableRow,
  test,
  USERS,
} from './support';

test('the area manager rejects a request for good', async ({ as }) => {
  const { id } = await createRequest();
  const manager = await as(USERS.manager);
  await manager.goto(`/solicitudes/${id}`);
  await confirmed(manager, 'Rechazar');
  await expect(fact(manager, 'Estado')).toHaveText('Rechazada');
  await expect(button(manager, 'Aprobar')).toHaveCount(0);
});

test('a rejected settlement opens a new one for the requester', async ({ as }) => {
  const { settlementId, title } = await createSettlement();
  await sendToControl(settlementId, '300.00');

  const control = await as(USERS.control);
  await control.goto(`/liquidaciones/${settlementId}`);
  await confirmed(control, 'Rechazar');
  await expect(fact(control, 'Estado')).toHaveText('Rechazada');

  const requester = await as(USERS.requester);
  await requester.goto('/liquidaciones');
  const rows = tableRow(requester, title);
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: 'Rechazada' })).toHaveCount(1);
  await rows.filter({ hasText: 'En edición' }).getByRole('link').click();
  await expect(requester.getByText('Todavía no hay documentos.')).toBeVisible();
});
