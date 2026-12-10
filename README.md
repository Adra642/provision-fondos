# Provisión de fondos

Aplicación web para pedir anticipos de gastos y liquidarlos: el empleado solicita fondos, su responsable aprueba, Control de Gestión autoriza, Tesorería entrega y, al liquidar los documentos de gasto, se consume presupuesto y se generan los asientos contables.

## Características

- Registro e inicio de sesión (correo, Google y GitHub) con Supabase Auth.
- Seis perfiles: Usuario General, Responsable de Área, Control de Gestión, Tesorería, Administrador y Pendiente de alta. La API comprueba rol, ámbito y estado en cada acción ([permisos](docs/permisos.md)).
- Ciclo de solicitud y de liquidación como tablas de transiciones, con observaciones, historial y rechazo.
- Documentos con justificante (PDF, JPG o PNG, 5 MB) en almacenamiento privado y enlaces de 60 segundos.
- Cierre con control de presupuesto, descuento por nómina o reembolso y asientos cuadrados.
- Interfaz con barra lateral, tema claro y oscuro, e Inicio con lo pendiente, cuadro de mando y gráficos según el rol.
- Bandeja, consultas, cuadro de mando y administración de usuarios, departamentos, presupuestos, catálogos y parámetros.

## En producción

| Servicio | URL |
| --- | --- |
| Web (Vercel) | https://provision-fondos.vercel.app |
| API (Render) | https://provision-fondos-api.onrender.com |
| Documentación de la API (Swagger) | https://provision-fondos-api.onrender.com/docs |

El plan gratuito de Render se duerme sin tráfico: la primera petición puede tardar un minuto. Para despertarlo, abre [/health](https://provision-fondos-api.onrender.com/health).

La [web de la presentación](https://adra642.github.io/provision-fondos-docs/) explica la autenticación, las máquinas de estado, el router y las pruebas ([repositorio](https://github.com/Adra642/provision-fondos-docs)).

## Arquitectura

```
Navegador (SPA) --inicio de sesión--> Supabase Auth (JWT)
       |--API REST + JWT--> NestJS --Prisma--> PostgreSQL
                              |-----> Supabase Storage (justificantes)
```

| Carpeta | Contenido |
| --- | --- |
| `apps/web` | SPA en TypeScript sin framework: router propio (History API), store Observer, Tailwind |
| `apps/api` | NestJS sobre Bun, Prisma 7; controladores finos y reglas en servicios y dominio |
| `packages/shared` | Esquemas Zod, enumerados y tipos compartidos |
| `e2e` | Pruebas Playwright |
| `docs` | [Reglas de negocio](docs/dominio.md), [modelo de datos](docs/modelo-datos.md), [plan](docs/plan.md), decisiones y prompts |

## Instalación local

Requisitos: Bun (ver `.bun-version`), Node 22+, Git y Podman o Docker.

```sh
bun install
cp .env.example .env
podman compose up -d   # PostgreSQL local en el puerto 54329 (o docker compose)
bun run db:generate    # cliente de Prisma (repetir tras cambiar el esquema)
bun run db:migrate     # aplica las migraciones
bun run db:seed        # datos semilla
bun run dev            # web en http://localhost:5173, API en http://localhost:3000
bun run dev:demo       # igual, pero con sustituto local de Supabase y datos de prueba (necesita el PostgreSQL local; no toca ningún servicio real)
```

Para **iniciar sesión** en local hace falta un proyecto Supabase propio: claves de firma JWT asimétricas, un bucket privado `justificantes` y, en `.env`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `SEED_PASSWORD`. Con esas variables, `db:seed` crea las cuentas de los usuarios base. Las pruebas no necesitan Supabase.

Usuarios base: `usuario@`, `usuario2@`, `comercial@` (responsable), `control@`, `tesoreria@` y `admin@`, todos `fondos.test`. La contraseña es la de `SEED_PASSWORD`.

## Pruebas y calidad

```sh
podman compose up -d                              # base de datos de las pruebas
(cd e2e && bunx playwright install chromium)      # solo la primera vez
bun run check          # Biome
bun run typecheck
bun run test           # unitarias e integración (API y web)
bun run test:e2e       # Playwright
bun run build
bun run docs           # referencia del código (JSDoc) en docs/api/
```

Usa `bun run test`, no `bun test`. Las E2E arrancan su propia API, web, base de datos y un sustituto local de Supabase ([decisión 0018](docs/decisiones/0018-e2e-con-sustituto-local-de-supabase.md)): no usan `.env` ni tocan producción. CI (GitHub Actions) ejecuta `check`, `typecheck`, `test` y `build` en cada pull request; las E2E solo en los pull requests hacia `main` y al subir cambios a `main`. Lefthook ejecuta `check` y `typecheck` antes de cada commit.

## Reiniciar los datos

`db:reset-data` vacía todas las tablas y vuelve a cargar la semilla. **Borra todos los datos.**

```sh
bun run db:reset-data -- --confirm                  # base de datos local
bun run db:reset-data -- --confirm --allow-remote   # base de datos remota
```

`db:migrate`, `db:seed` y `db:reset-data` actúan sobre `DATABASE_URL` de `.env`: compruébala antes. Las cuentas de Supabase Auth no se borran; `db:seed` les aplica `SEED_PASSWORD`.

## Despliegue

- **Web:** Vercel, directorio raíz `apps/web` (ver `apps/web/vercel.json`).
- **API:** Render con el `Dockerfile` de la raíz y `render.yaml`; aplica las migraciones al arrancar ([decisión 0012](docs/decisiones/0012-api-sobre-bun-y-docker-en-render.md)). Despliega `main` cuando la CI pasa ([decisión 0024](docs/decisiones/0024-despliegue-optimizado.md)).
- **Datos y autenticación:** Supabase, con RLS activado en todas las tablas y sin políticas.

Variables: ver `.env.example`. La clave secreta de Supabase y `DATABASE_URL` solo existen en la API.

## Vibe coding

El proyecto se ha desarrollado con asistentes de IA (Claude Code), con las reglas y el proceso versionados:

- [`CLAUDE.md`](CLAUDE.md): stack, convenciones y reglas que el asistente no puede saltarse (no inventar reglas de negocio, `Decimal`, permisos en la API).
- [`docs/dominio.md`](docs/dominio.md): fuente de verdad del negocio; las dudas se resuelven preguntando y se registran en [`docs/decisiones/`](docs/decisiones).
- Skills en [`.claude/skills/`](.claude/skills): `api-module`, `spa-view`, `workflow-transition`, `testing`, `verify` y `prompt-log`.
- Hook [`.claude/hooks/log-prompt.ts`](.claude/hooks/log-prompt.ts): guarda cada prompt en el registro.
- [`docs/prompts/registro.md`](docs/prompts/registro.md): qué se pidió, qué se generó y qué hubo que corregir en cada fase; [`fases.md`](docs/prompts/fases.md) y [`planificacion.md`](docs/prompts/planificacion.md) recogen los prompts de partida.

Forma de trabajo: plan antes de cambios grandes, una fase por rama y pull request, pruebas junto al código y commits pequeños. Guion de la demo y notas técnicas en [`docs/demo.md`](docs/demo.md).
