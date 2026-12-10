import { startApp } from './app';
import { createSupabaseAuthFromEnv } from './auth/auth';
import { initTheme } from './state/theme';
import './styles.css';

const container = document.getElementById('app');
initTheme();
if (container) {
  void startApp(container, {
    auth: createSupabaseAuthFromEnv(),
    apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  });
}
