import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mountContainer } from '../test/fakes';
import { createRouter, type Route, type Router } from './router';

let container: HTMLElement;
let router: Router;
let cleaned: string[];

const page =
  (name: string): Route['view'] =>
  (target, context) => {
    target.textContent = `${name}:${JSON.stringify(context.params)}`;
    return () => cleaned.push(name);
  };

function start(routes: Route[]): void {
  router = createRouter({ routes, container, notFound: page('notfound') });
  router.start();
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  container = mountContainer();
  cleaned = [];
});

afterEach(() => router.stop());

describe('router', () => {
  it('renders the route of the current location', () => {
    window.history.replaceState(null, '', '/solicitudes');
    start([{ path: '/solicitudes', view: page('list') }]);
    expect(container.textContent).toBe('list:{}');
  });

  it('navigates without reloading, updates the URL and cleans the previous view', () => {
    start([
      { path: '/', view: page('home') },
      { path: '/solicitudes', view: page('list') },
    ]);
    router.navigate('/solicitudes');
    expect(window.location.pathname).toBe('/solicitudes');
    expect(container.textContent).toBe('list:{}');
    expect(cleaned).toEqual(['home']);
  });

  it('extracts and decodes path parameters', () => {
    start([{ path: '/solicitudes/:id', view: page('detail') }]);
    router.navigate('/solicitudes/42');
    expect(container.textContent).toBe('detail:{"id":"42"}');
  });

  it('shows the not-found view for unknown paths', () => {
    start([{ path: '/', view: page('home') }]);
    router.navigate('/nope');
    expect(container.textContent).toContain('notfound');
  });

  it('follows guard redirects and replaces the history entry', () => {
    start([
      { path: '/login', view: page('login') },
      { path: '/privado', view: page('private'), guards: [() => '/login'] },
    ]);
    router.navigate('/privado');
    expect(window.location.pathname).toBe('/login');
    expect(container.textContent).toBe('login:{}');
  });

  it('does not loop forever when guards redirect to each other', () => {
    start([
      { path: '/a', view: page('a'), guards: [() => '/b'] },
      { path: '/b', view: page('b'), guards: [() => '/a'] },
    ]);
    router.navigate('/a');
    // Five redirects later it renders where it is.
    expect(window.location.pathname).toBe('/b');
    expect(container.textContent).toBe('b:{}');
  });

  it('intercepts same-origin link clicks but not external or modified ones', () => {
    start([
      { path: '/', view: page('home') },
      { path: '/solicitudes', view: page('list') },
    ]);
    const link = document.createElement('a');
    link.href = '/solicitudes';
    document.body.append(link);
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    expect(container.textContent).toBe('list:{}');

    router.navigate('/');
    const modified = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      ctrlKey: true,
    });
    link.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);

    const external = document.createElement('a');
    external.href = 'https://example.com/x';
    document.body.append(external);
    const externalClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    external.dispatchEvent(externalClick);
    expect(externalClick.defaultPrevented).toBe(false);
  });

  it('reports which paths exist', () => {
    start([{ path: '/solicitudes/:id', view: page('detail') }]);
    expect(router.has('/solicitudes/7')).toBe(true);
    expect(router.has('/otra')).toBe(false);
  });
});
