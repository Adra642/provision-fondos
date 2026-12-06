# Provisión de fondos

Aplicación web para gestionar la provisión de fondos. **Estado: estructura inicial.**

## Requisitos

Bun (ver `.bun-version`), Node 22+ y Git.

## Instalación

```sh
bun install
cp .env.example .env
podman compose up -d   # PostgreSQL local (o docker compose)
bun run db:generate    # cliente de Prisma (repetir tras cambiar el esquema)
bun run db:migrate     # aplica las migraciones
bun run db:seed        # datos semilla
```

## Scripts

`bun run dev`, `db:generate`, `check`, `typecheck`, `test`, `test:e2e`, `build`, `db:migrate`, `db:seed`.

## Estructura

`apps/api` (NestJS), `apps/web` (Vite), `packages/shared`, `e2e`, `docs`.

## Despliegue

- **Web:** Vercel, directorio raíz `apps/web` (ver `apps/web/vercel.json`).
- **API:** Render con el `Dockerfile` de la raíz y `render.yaml`. La API corre sobre Bun (decisión 0012).
- **Datos y autenticación:** Supabase.

Variables: ver `.env.example`. La clave secreta de Supabase y `DATABASE_URL` solo existen en Render.

## Modelo de datos y reglas de negocio

Pendiente.
