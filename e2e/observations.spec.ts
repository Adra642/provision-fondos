import {
  addInvoice,
  button,
  createRequest,
  createSettlement,
  expect,
  fact,
  observe,
  sendToControl,
  test,
  USERS,
} from './support';

test('an observed request is corrected, answered and approved', async ({ as }) => {
  const { id } = await createRequest();
  const manager = await as(USERS.manager);
  await manager.goto(`/solicitudes/${id}`);
  await observe(manager, 'Indica el cliente que visitas');
  await expect(fact(manager, 'Estado')).toHaveText('Observada');

  const requester = await as(USERS.requester);
  await requester.goto(`/solicitudes/${id}`);
  await requester.getByRole('link', { name: 'Editar' }).click();
  await expect(requester.getByText('Indica el cliente que visitas')).toBeVisible();
  await requester.getByLabel('Descripción').fill('Visita a Industrias Norte');
  await requester.getByLabel('Respuesta a la observación').fill('Añadido el cliente');
  await button(requester, 'Guardar solicitud').click();
  await expect(fact(requester, 'Estado')).toHaveText('En edición');
  await expect(requester.getByText('Añadido el cliente')).toBeVisible();

  await manager.goto(`/solicitudes/${id}`);
  await button(manager, 'Aprobar').click();
  await expect(fact(manager, 'Estado')).toHaveText('Aprobada');
});

test('the area manager observes a settlement and the requester sends it again', async ({ as }) => {
  const { settlementId } = await createSettlement();
  await addInvoice(settlementId, '300.00');
  const path = `/liquidaciones/${settlementId}`;

  const requester = await as(USERS.requester);
  await requester.goto(path);
  await button(requester, 'Enviar a aprobación').click();
  await expect(fact(requester, 'Estado')).toHaveText('Pendiente de aprobación');

  const manager = await as(USERS.manager);
  await manager.goto(path);
  await observe(manager, 'Falta el detalle del gasto');
  await expect(fact(manager, 'Observada por')).toHaveText('el responsable de área');

  await requester.goto(path);
  await expect(requester.getByText('Falta el detalle del gasto')).toBeVisible();
  await button(requester, 'Editar').click();
  await expect(fact(requester, 'Estado')).toHaveText('En edición');
  await button(requester, 'Enviar a aprobación').click();
  await expect(fact(requester, 'Estado')).toHaveText('Pendiente de aprobación');
});

test('after Control observes, the area manager resends or returns the settlement', async ({
  as,
}) => {
  const { settlementId } = await createSettlement();
  await sendToControl(settlementId, '300.00');
  const path = `/liquidaciones/${settlementId}`;
  const control = await as(USERS.control);
  const manager = await as(USERS.manager);

  await control.goto(path);
  await observe(control, 'Revisa la partida');
  await expect(fact(control, 'Observada por')).toHaveText('Control de Gestión');

  await manager.goto(path);
  await button(manager, 'Enviar a Control de Gestión').click();
  await expect(fact(manager, 'Estado')).toHaveText('Enviada a Control de Gestión');

  await control.goto(path);
  await observe(control, 'Sigue sin estar claro');
  await expect(fact(control, 'Estado')).toHaveText('Observada');

  await manager.goto(path);
  await button(manager, 'Devolver al solicitante').click();
  // Back in Editing it leaves the manager's scope, so the app returns to the list.
  await expect(manager).toHaveURL(/\/liquidaciones$/);

  const requester = await as(USERS.requester);
  await requester.goto(path);
  await expect(fact(requester, 'Estado')).toHaveText('En edición');
});
