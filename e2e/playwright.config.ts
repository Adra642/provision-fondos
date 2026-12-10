import { defineConfig } from '@playwright/test';
import { API_URL, apiEnv, FAKE_SUPABASE_URL, WEB_PORT, WEB_URL, webEnv } from './env';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  // One database and one set of system parameters: tests run one at a time.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: WEB_URL, trace: 'retain-on-failure' },
  // Started in this order; an already running server is never reused (see env.ts).
  webServer: [
    {
      command: 'bun fake-supabase.ts',
      url: `${FAKE_SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
      reuseExistingServer: false,
    },
    {
      command: 'bun test/e2e-db.ts && bun run build && bun dist/main.js',
      cwd: '../apps/api',
      env: apiEnv,
      url: `${API_URL}/health`,
      timeout: 180_000,
      reuseExistingServer: false,
    },
    {
      command: `bunx vite --port ${WEB_PORT} --strictPort --bypass-lock`,
      cwd: '../apps/web',
      env: webEnv,
      url: WEB_URL,
      reuseExistingServer: false,
    },
  ],
});
