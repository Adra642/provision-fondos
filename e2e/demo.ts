/**
 * Runs the whole application against the local stand-ins used by the end-to-end tests, to
 * click through it by hand without touching any real service. Stop it with Ctrl+C.
 * Run from the repository root: bun run dev:demo (needs the local PostgreSQL).
 */
import { type ChildProcess, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { API_URL, apiEnv, FAKE_SUPABASE_URL, PASSWORD, WEB_PORT, WEB_URL, webEnv } from './env';

const children: ChildProcess[] = [];

function run(command: string, cwd: string, env: Record<string, string> = {}): void {
  children.push(
    spawn(command, {
      cwd: resolve(import.meta.dirname, cwd),
      env: { ...process.env, ...env },
      shell: true,
      stdio: 'inherit',
      detached: true,
    }),
  );
}

async function waitFor(url: string): Promise<void> {
  for (let attempt = 0; attempt < 600; attempt++) {
    const ready = await fetch(url).then(
      (response) => response.ok,
      () => false,
    );
    if (ready) return;
    await new Promise((done) => setTimeout(done, 300));
  }
  throw new Error(`${url} did not start`);
}

function stop(): void {
  for (const child of children) {
    if (child.pid) process.kill(-child.pid, 'SIGTERM');
  }
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

run('bun fake-supabase.ts', '.');
await waitFor(`${FAKE_SUPABASE_URL}/auth/v1/.well-known/jwks.json`);
run('bun test/e2e-db.ts && bun run build && bun dist/main.js', '../apps/api', apiEnv);
await waitFor(`${API_URL}/health`);
run(`bunx vite --port ${WEB_PORT} --strictPort --bypass-lock`, '../apps/web', webEnv);
await waitFor(WEB_URL);
console.log(`\nDemo ready: ${WEB_URL}`);
console.log('Users: usuario@, usuario2@, comercial@, control@, tesoreria@, admin@ (fondos.test)');
console.log(`Password: ${PASSWORD}\n`);
