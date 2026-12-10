import { showError } from './feedback';
import { actionErrorText } from './messages';
import { showToast } from './toast';
import { setBusy } from './ui';

interface Action<T> {
  call: () => Promise<T>;
  /** Where a failure is written; it is cleared before the call. */
  error: HTMLElement;
  /** The pressed button: spinner and disabled until the answer, restored on failure. */
  busy?: HTMLButtonElement;
  /** Other controls that stay disabled while the call runs. */
  lock?: readonly { disabled: boolean }[];
  /** Toast shown when the call succeeds. */
  success?: string;
  /** Normally reloads or leaves the screen, so controls are only restored on failure. */
  done: (result: T) => void;
}

/** Runs a change against the API, blocking double clicks and reporting how it went. */
export function runAction<T>({ call, error, busy, lock = [], success, done }: Action<T>): void {
  for (const control of lock) control.disabled = true;
  if (busy) setBusy(busy, true);
  showError(error, '');
  call().then(
    (result) => {
      if (success) showToast(success);
      done(result);
    },
    (failure: unknown) => {
      showError(error, actionErrorText(failure));
      if (busy) setBusy(busy, false);
      for (const control of lock) control.disabled = false;
    },
  );
}
