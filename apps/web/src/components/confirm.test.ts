import { fireEvent, getByRole } from '@testing-library/dom';
import { afterEach, describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { initTheme, toggleTheme } from '../state/theme';
import { confirmAction } from './confirm';

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.classList.remove('dark');
  window.localStorage.clear();
});

const press = (name: string) =>
  fireEvent.click(getByRole(document.body, 'button', { name, hidden: true }));

describe('confirmation dialog', () => {
  it('resolves true only when accepted, and leaves nothing behind', async () => {
    const answer = confirmAction('¿Seguro?');
    expect(document.body.textContent).toContain('¿Seguro?');
    press(es.confirm.accept);
    expect(await answer).toBe(true);
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('resolves false on going back', async () => {
    const answer = confirmAction('¿Seguro?', true);
    press(es.confirm.back);
    expect(await answer).toBe(false);
  });

  it('resolves false when the person leaves the screen', async () => {
    const answer = confirmAction('¿Seguro?');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(await answer).toBe(false);
  });
});

describe('theme', () => {
  it('remembers the choice for the next visit', () => {
    initTheme();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    toggleTheme();
    document.documentElement.classList.remove('dark');
    initTheme();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
