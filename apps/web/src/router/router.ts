/** What a view receives about the current navigation. */
export interface RouteContext {
  path: string;
  params: Record<string, string>;
  navigate(path: string, options?: { replace?: boolean }): void;
}

export type ViewCleanup = () => void;
/** A view renders into the container and may return a cleanup function. */
export type View = (container: HTMLElement, context: RouteContext) => ViewCleanup | undefined;
/** A guard returns the path to redirect to, or null to let the navigation continue. */
export type Guard = (context: RouteContext) => string | null;

export interface Route {
  path: string;
  view: View;
  guards?: Guard[];
}

export interface Router {
  start(): void;
  stop(): void;
  navigate(path: string, options?: { replace?: boolean }): void;
  /** Renders the current location again, for example after the session changed. */
  refresh(): void;
  has(path: string): boolean;
}

interface Options {
  routes: Route[];
  container: HTMLElement;
  notFound: View;
  /** Called after a screen is rendered, for example to mark it in the navigation. */
  onRender?(): void;
}

const MAX_REDIRECTS = 5;

function compile(pattern: string): { regex: RegExp; names: string[] } {
  const names: string[] = [];
  const source = pattern
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        names.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${source}/?$`), names };
}

/**
 * Client-side router on the History API: no page reloads, `:param` segments, guards with
 * redirects, link interception and cleanup of the previous view.
 * Errors: a redirect loop longer than five hops falls back to the not-found view.
 */
export function createRouter(options: Options): Router {
  const compiled = options.routes.map((route) => ({ route, ...compile(route.path) }));
  let cleanup: ViewCleanup | undefined;
  let started = false;

  const match = (path: string) => {
    for (const entry of compiled) {
      const found = entry.regex.exec(path);
      if (found) {
        const params: Record<string, string> = {};
        entry.names.forEach((name, index) => {
          params[name] = decodeURIComponent(found[index + 1] ?? '');
        });
        return { route: entry.route, params };
      }
    }
    return null;
  };

  const render = (rawPath: string, redirects = 0): void => {
    const path = new URL(rawPath, window.location.origin).pathname;
    const matched = match(path);
    const context: RouteContext = {
      path,
      params: matched?.params ?? {},
      navigate: (target, opts) => router.navigate(target, opts),
    };
    for (const guard of matched?.route.guards ?? []) {
      const redirect = guard(context);
      if (redirect !== null && redirect !== path) {
        if (redirects >= MAX_REDIRECTS) break;
        window.history.replaceState(null, '', redirect);
        render(redirect, redirects + 1);
        return;
      }
    }
    cleanup?.();
    options.container.replaceChildren();
    const view = matched?.route.view ?? options.notFound;
    cleanup = view(options.container, context);
    options.onRender?.();
  };

  const onPopState = (): void => render(window.location.pathname);

  const onClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as Element | null)?.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    event.preventDefault();
    router.navigate(url.pathname + url.search);
  };

  const router: Router = {
    start() {
      if (started) return;
      started = true;
      window.addEventListener('popstate', onPopState);
      document.addEventListener('click', onClick);
      render(window.location.pathname);
    },
    stop() {
      started = false;
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onClick);
      cleanup?.();
      cleanup = undefined;
    },
    navigate(path, navOptions) {
      if (navOptions?.replace) window.history.replaceState(null, '', path);
      else window.history.pushState(null, '', path);
      render(path);
    },
    refresh() {
      render(window.location.pathname);
    },
    has(path) {
      return match(path) !== null;
    },
  };
  return router;
}
