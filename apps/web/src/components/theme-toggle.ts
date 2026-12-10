import { el } from '../dom';
import { es } from '../i18n/es';
import { isDark, toggleTheme } from '../state/theme';
import { icon } from './icons';

/** Dark theme switch; `aria-pressed` tells whether it is on. */
export function themeToggle(className: string): HTMLButtonElement {
  const control = el('button', { class: className, attrs: { type: 'button' } });
  const render = (): void => {
    control.setAttribute('aria-pressed', String(isDark()));
    control.replaceChildren(icon(isDark() ? 'sun' : 'moon'), es.theme.dark);
  };
  control.addEventListener('click', () => {
    toggleTheme();
    render();
  });
  render();
  return control;
}
