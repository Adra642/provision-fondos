/** Claude Code UserPromptSubmit hook: appends each prompt to the Spanish prompt log. */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

try {
  const input = JSON.parse(await Bun.stdin.text()) as { prompt?: string };
  if (input.prompt) {
    const dir = join(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), 'docs', 'prompts');
    mkdirSync(dir, { recursive: true });
    const quoted = input.prompt.replace(/^/gm, '> ');
    appendFileSync(join(dir, 'registro.md'), `\n### ${new Date().toISOString()}\n\n${quoted}\n`);
  }
} catch (error) {
  // Logging must never block the prompt.
  console.error('prompt log failed:', error);
}
