import {
  button,
  confirmed,
  expect,
  fact,
  tableRow,
  test,
  today,
  USERS,
  uniqueTitle,
} from './support';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n');

test('a funds request goes from creation to an authorized settlement with its entries', async ({
  as,
}) => {
  const title = uniqueTitle('Feria');
  const requester = await as(USERS.requester);

  await requester.goto('/solicitudes');
  await requester.getByRole('link', { name: 'Nueva solicitud' }).click();
  await requester.getByLabel('Título').fill(title);
  await requester.getByLabel('Descripción').fill('Asistencia a una feria del sector');
  await requester.getByLabel('Importe', { exact: true }).fill('300');
  await requester.getByLabel('Partida presupuestaria').selectOption({ index: 1 });
  await requester.getByLabel('Fecha en que se necesitan los fondos').fill(today());
  await requester.getByLabel('Días para gastar').fill('5');
  await button(requester, 'Guardar solicitud').click();
  await expect(fact(requester, 'Estado')).toHaveText('En edición');
  const requestPath = new URL(requester.url()).pathname;

  const manager = await as(USERS.manager);
  await manager.goto('/bandeja');
  await tableRow(manager, title).getByRole('link').click();
  await button(manager, 'Aprobar').click();
  await expect(fact(manager, 'Estado')).toHaveText('Aprobada');

  const control = await as(USERS.control);
  await control.goto(requestPath);
  await confirmed(control, 'Autorizar');
  await expect(fact(control, 'Estado')).toHaveText('Autorizada');

  const treasury = await as(USERS.treasury);
  await treasury.goto(requestPath);
  await confirmed(treasury, 'Entregar fondos');
  await expect(fact(treasury, 'Estado')).toHaveText('Entregada');

  await requester.goto('/liquidaciones');
  await tableRow(requester, title).getByRole('link').click();
  await expect(fact(requester, 'Estado')).toHaveText('En edición');
  const settlementPath = new URL(requester.url()).pathname;

  await requester.getByLabel('Tipo de documento').selectOption({ label: 'Factura' });
  await requester.getByLabel('N.º de documento').fill('F-2026-001');
  await requester.getByLabel('Fecha del documento').fill(today());
  await requester.getByLabel('Importe total').fill('300.00');
  await requester.getByLabel('IVA').fill('52.07');
  await requester.getByLabel('Tipo de gasto').selectOption({ label: 'Transporte' });
  await button(requester, 'Añadir documento').click();
  await expect(tableRow(requester, 'F-2026-001')).toBeVisible();

  await requester
    .getByLabel('Adjuntar justificante 1')
    .setInputFiles({ name: 'factura.pdf', mimeType: 'application/pdf', buffer: PDF });
  const view = requester.getByRole('button', { name: 'Ver justificante' });
  await expect(view).toBeVisible();
  const link = requester.waitForResponse((response) => response.url().endsWith('/receipt'));
  await view.click();
  const { url } = (await (await link).json()) as { url: string };
  expect(await (await requester.request.get(url)).body()).toEqual(PDF);

  await button(requester, 'Enviar a aprobación').click();
  await expect(fact(requester, 'Estado')).toHaveText('Pendiente de aprobación');

  await manager.goto(settlementPath);
  await button(manager, 'Aprobar').click();
  await expect(fact(manager, 'Estado')).toHaveText('Aprobada');
  await button(manager, 'Enviar a Control de Gestión').click();
  await expect(fact(manager, 'Estado')).toHaveText('Enviada a Control de Gestión');

  await control.goto(settlementPath);
  await confirmed(control, 'Autorizar liquidación');
  await expect(fact(control, 'Estado')).toHaveText('Autorizada');
  await expect(control.getByRole('heading', { name: 'Asientos contables' })).toBeVisible();
  await expect(tableRow(control, '6240')).toContainText('300');

  await control.goto('/');
  await expect(control.getByRole('heading', { name: 'Cuadro de mando' })).toBeVisible();
  await expect(control.getByRole('heading', { name: 'Solicitudes por estado' })).toBeVisible();
  await control.goto('/consultas');
  await expect(control.getByRole('heading', { name: 'Consultas' })).toBeVisible();
  await expect(tableRow(control, 'COMERCIAL').first()).toBeVisible();
});
