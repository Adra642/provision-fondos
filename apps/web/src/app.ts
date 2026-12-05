import { es } from './i18n/es';

/** Renders the application shell into the container and returns its cleanup function. */
export function renderApp(container: HTMLElement): () => void {
  const title = document.createElement('h1');
  title.className = 'text-2xl font-semibold p-6';
  title.textContent = es.app.title;
  container.replaceChildren(title);
  return () => container.replaceChildren();
}
