# Project: fund provision / expense advance system

University project, due 2026-12-11. Business rules: @docs/dominio.md. Plan: docs/plan.md.

## Stack

Bun workspaces. apps/web: vanilla TypeScript, Vite, Tailwind (no UI framework). apps/api: NestJS, Prisma 7 (do not use Prisma 8 APIs). packages/shared: Zod schemas. Supabase (Postgres, Auth, Storage). Biome. Vitest, Playwright.

## Commands

Create these root scripts and keep them working: `dev`, `check` (Biome), `typecheck`, `test`, `test:e2e`, `build`.
Use `bun run test`, never `bun test`.

## Language

- Code, identifiers, comments, JSDoc and commits: English.
- UI text and documentation: Spanish. UI strings live in apps/web/src/i18n/es.ts.
- Database names stay in Spanish, mapped from English Prisma models.

## Code rules

- Strict TypeScript, no `any`. Small functions, clear names.
- Validate input with shared Zod schemas; never duplicate them.
- Controllers are thin. Business rules live in services and domain functions.
- Patterns only where they help: State (transition tables), Strategy (settlement adjustment), Repository (Prisma access), Observer (web store).
- Money uses Decimal, never floating point.
- JSDoc on exported functions and classes: purpose, business rule, errors. Do not repeat types.
- The API enforces role, scope and state on every action.
- Never use `innerHTML` with user data. Never commit secrets or `.env`.

## Tooling notes

- API tsconfig needs `experimentalDecorators` and `emitDecoratorMetadata`.
- API Vitest uses `unplugin-swc`.
- Biome: enable `unsafeParameterDecoratorsEnabled`; disable `useImportType` for apps/api.

## Workflow

- Plan before large changes. Ask when a business rule is missing; do not invent it.
- Write tests with the code. Done means: verify skill passes, permissions tested, docs updated.
- Small commits. Record decisions in docs/decisiones/.
