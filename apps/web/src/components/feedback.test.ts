import { afterEach, describe, expect, it, vi } from 'vitest';
import { es } from '../i18n/es';
import { showToast } from './toast';
import { button, setBusy } from './ui';
import { watchServerWakeUp } from './wake';

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('loading feedback', () => {
  it('locks a busy button and restores it', () => {
    const control = button('Guardar', { icon: 'save' });
    setBusy(control, true);
    expect(control.disabled).toBe(true);
    expect(control.getAttribute('aria-busy')).toBe('true');
    expect(control.querySelector('.spinner')).not.toBeNull();
    setBusy(control, false);
    expect(control.disabled).toBe(false);
    expect(control.querySelector('.spinner')).toBeNull();
    expect(control.textContent).toBe('Guardar');
  });

  it('announces a toast and removes it after a while', () => {
    vi.useFakeTimers();
    showToast('Hecho');
    const region = document.getElementById('toasts');
    expect(region?.getAttribute('aria-live')).toBe('polite');
    expect(region?.textContent).toBe('Hecho');
    vi.advanceTimersByTime(4000);
    expect(region?.textContent).toBe('');
  });

  it('shows the wake-up notice only while a slow server has not answered', async () => {
    vi.useFakeTimers();
    let answer = (): void => {};
    watchServerWakeUp(
      document.body,
      () =>
        new Promise<void>((done) => {
          answer = done;
        }),
    );
    vi.advanceTimersByTime(2000);
    expect(document.body.textContent).toBe('');
    vi.advanceTimersByTime(1000);
    expect(document.body.textContent).toBe(es.server.waking);
    answer();
    await vi.advanceTimersByTimeAsync(0);
    expect(document.body.textContent).toBe('');
  });

  it('shows nothing when the server answers quickly', async () => {
    vi.useFakeTimers();
    watchServerWakeUp(document.body, () => Promise.resolve());
    await vi.advanceTimersByTimeAsync(5000);
    expect(document.body.textContent).toBe('');
  });
});
