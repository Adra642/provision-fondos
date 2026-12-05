import { defineConfig } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  use: { baseURL },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'bun run --cwd ../apps/web dev', url: baseURL, reuseExistingServer: true },
});
