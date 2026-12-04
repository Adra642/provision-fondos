import { expect, it } from 'vitest';
import { renderHome } from '../src/views/home';

it('muestra la página inicial en español', () => {
  const root = document.createElement('div');
  renderHome(root);
  expect(root.querySelector('h1')?.textContent).toBe('Provisión de fondos');
});
