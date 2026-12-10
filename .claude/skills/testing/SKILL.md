---

name: testing
description: Use when writing or running unit, integration or end-to-end tests.
---

- Unit and integration: Vitest via `bun run test`. E2E: Playwright via `bun run test:e2e`.
- Name tests after the business behaviour. Cover boundaries and forbidden cases.
- E2E runs against local services and the Supabase stand-in `e2e/fake-supabase.ts` (decision 0018), never production.
- Sign in with seeded email users; do not automate Google or GitHub.
- Use role or label locators, no fixed waits. Each test creates the data it needs.
- Never weaken or skip a test to make it pass.
