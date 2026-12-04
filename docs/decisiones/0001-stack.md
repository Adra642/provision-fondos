# ADR 0001: Stack tecnológico

## Contexto

Aplicación de provisión de fondos con frontend web, API y base de datos. La estructura es tentativa
y se confirmará al aprobar el plan. Las decisiones de `07-preguntas-abiertas.md` siguen pendientes.

## Decisión

- Monorepo con Bun workspaces: `apps/web`, `apps/api`, `packages/shared`.
- Web: Vite, TypeScript, Tailwind CSS 4, Supabase JS, Zod. Despliegue en Vercel.
- API: NestJS 12 (ESM), Swagger, Prisma 7 sobre PostgreSQL (Supabase). Despliegue en Render.
- Calidad: Biome, Lefthook, Vitest, Playwright, TypeDoc, GitHub Actions.

## Cambios respecto a CREAR-REPOSITORIO.md

- NestJS 12 es ESM (`"type": "module"`), por lo que no se usa `moduleFormat = "cjs"` en Prisma.
- `biome.json` usa el esquema 2.6.10 y `"preset": "recommended"`.
- Node local es 22 (CI usa 24).

## Consecuencias

- El build de la API con `tsc` emite ESM sin extensiones `.js`; solo funciona con Bun (como en
  `render.yaml`). Revisar al desplegar. Pendiente comprobar la resolución de `packages/shared`.
