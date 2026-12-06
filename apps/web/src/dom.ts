type Child = Node | string;

interface ElementOptions {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
}

/**
 * Builds an element with createElement and textContent only, so user data can never become markup.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.class) element.className = options.class;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs ?? {}))
    element.setAttribute(name, value);
  for (const child of children) element.append(child);
  return element;
}
