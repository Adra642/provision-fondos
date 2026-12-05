---

name: verify
description: Run all quality checks before committing or declaring a task done.
---

Run in order and fix failures before continuing:

1. `bun run check`
2. `bun run typecheck`
3. `bun run test`
4. `bun run build`

Run `bun run test:e2e` when a user flow changed. Report what ran and what failed; never claim a check passed if it did not run.
