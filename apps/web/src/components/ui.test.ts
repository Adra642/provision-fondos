import { describe, expect, it } from 'vitest';
import { button } from './ui';

describe('button', () => {
  it('is named by its text, with the icon hidden from assistive technology', () => {
    const control = button('Entrar', { icon: 'login', type: 'submit' });
    expect(control.textContent).toBe('Entrar');
    expect(control.type).toBe('submit');
    expect(control.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('does not submit a form unless asked to', () => {
    expect(button('Anular').type).toBe('button');
  });
});
