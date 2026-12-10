import { fireEvent, getByRole } from '@testing-library/dom';
import { es } from '../i18n/es';
import { settle } from './fakes';

/** Accepts the open confirmation and lets the action that waited for it start. */
export async function accept(): Promise<void> {
  fireEvent.click(getByRole(document.body, 'button', { name: es.confirm.accept, hidden: true }));
  await settle();
}
