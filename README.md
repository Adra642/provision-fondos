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

## Reiniciar los datos

`db:reset-data` vacía todas las tablas y vuelve a cargar la semilla: solo quedan los usuarios base. **Borra todos los datos.**

```sh
bun run db:reset-data -- --confirm                  # base de datos local
bun run db:reset-data -- --confirm --allow-remote   # base de datos remota
```

`db:migrate`, `db:seed` y `db:reset-data` actúan sobre `DATABASE_URL` de `.env`: compruébala antes. Las cuentas de Supabase Auth no se borran; `db:seed` aplica `SEED_PASSWORD` a las de los usuarios base.

## Estructura

`apps/api` (NestJS), `apps/web` (Vite), `packages/shared`, `e2e`, `docs`.

## Despliegue

- **Web:** Vercel, directorio raíz `apps/web` (ver `apps/web/vercel.json`).
- **API:** Render con el `Dockerfile` de la raíz y `render.yaml`. La API corre sobre Bun (decisión 0012).
- **Datos y autenticación:** Supabase.

Variables: ver `.env.example`. La clave secreta de Supabase y `DATABASE_URL` solo existen en Render.

## Modelo de datos y reglas de negocio

Pendiente.
