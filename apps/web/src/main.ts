import { startApp } from './app';
import { createSupabaseAuthFromEnv } from './auth/auth';
import './styles.css';

const container = document.getElementById('app');
if (container) {
  void startApp(container, {
    auth: createSupabaseAuthFromEnv(),
    apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  });
}
