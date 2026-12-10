import {
  addInvoice,
  button,
  confirmed,
  createSettlement,
  expect,
  fact,
  sendToControl,
  setDifferenceLimit,
  tableRow,
  test,
  USERS,
} from './support';

// The difference limit is a system parameter: leave it at its default for the other specs.
test.afterEach(async () => {
  await setDifferenceLimit('0');
});

test('with the default limit, documents that do not match cannot be sent', async ({ as }) => {
  const { settlementId } = await createSettlement();
  await addInvoice(settlementId, '250.00');
  const requester = await as(USERS.requester);
  await requester.goto(`/liquidaciones/${settlementId}`);
  await expect(button(requester, 'Enviar a aprobación')).toBeDisabled();
  await expect(requester.getByText('No se puede enviar')).toBeVisible();
});

for (const scenario of [
  { total: '250.00', result: 'Descuento por nómina' },
  { total: '340.00', result: 'Reembolso' },
]) {
  test(`once the administrator widens the limit, ${scenario.result} closes the settlement`, async ({
    as,
  }) => {
    const admin = await as(USERS.admin);
    await admin.goto('/admin/parametros');
    await admin.getByLabel('Límite de la diferencia (€)').fill('100');
    await tableRow(admin, 'Límite de la diferencia')
      .getByRole('button', { name: 'Guardar' })
      .click();
    await expect(admin.getByText('Cambios guardados.')).toBeVisible();

    const { settlementId } = await createSettlement();
    await sendToControl(settlementId, scenario.total);
    const control = await as(USERS.control);
    await control.goto(`/liquidaciones/${settlementId}`);
    await expect(fact(control, 'Cierre de la liquidación')).toHaveText(scenario.result);
    await confirmed(control, 'Autorizar liquidación');
    await expect(fact(control, 'Estado')).toHaveText('Autorizada');
    await expect(control.getByRole('heading', { name: 'Asientos contables' })).toBeVisible();
  });
}
