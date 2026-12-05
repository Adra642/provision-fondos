import { describe, expect, it } from 'vitest';
import { renderApp } from './app';
import { es } from './i18n/es';

describe('renderApp', () => {
  it('shows the application title and cleans up', () => {
    const container = document.createElement('div');
    const cleanup = renderApp(container);
    expect(container.querySelector('h1')?.textContent).toBe(es.app.title);
    cleanup();
    expect(container.childElementCount).toBe(0);
  });
});
