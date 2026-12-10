import { el } from '../dom';
import { es } from '../i18n/es';
import { button } from './ui';

const t = es.confirm;

/**
 * Asks before an action that cannot be undone, in a modal that traps focus and closes with
 * Escape. Resolves to false when dismissed, including by leaving the screen.
 */
export function confirmAction(message: string, danger = false): Promise<boolean> {
  const accept = button(t.accept, { variant: danger ? 'danger' : 'primary', icon: 'check' });
  const back = button(t.back, { variant: 'secondary', icon: 'undo' });
  const dialog = el(
    'dialog',
    {
      class:
        'toast m-auto w-[min(26rem,92vw)] rounded-xl border bg-surface p-5 text-fg shadow-xl backdrop:bg-black/50',
      attrs: { 'aria-labelledby': 'confirm-title', 'aria-describedby': 'confirm-message' },
    },
    [
      el('h2', { class: 'text-lg font-semibold', text: t.title, attrs: { id: 'confirm-title' } }),
      el('p', { class: 'py-3', text: message, attrs: { id: 'confirm-message' } }),
      el('div', { class: 'flex justify-end gap-2' }, [back, accept]),
    ],
  );
  return new Promise((resolve) => {
    let accepted = false;
    const finish = (): void => {
      window.removeEventListener('popstate', finish);
      dialog.remove();
      resolve(accepted);
    };
    accept.addEventListener('click', () => {
      accepted = true;
      finish();
    });
    back.addEventListener('click', finish);
    // Escape closes the dialog natively, firing only this event.
    dialog.addEventListener('close', finish);
    window.addEventListener('popstate', finish);
    document.body.append(dialog);
    dialog.showModal();
    // The safe choice has the focus.
    back.focus();
  });
}
