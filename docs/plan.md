# Plan de desarrollo: Provisión de Fondos / Anticipo de Gastos

Entrega: **viernes 11 de diciembre de 2026**. Un desarrollador principal. Reglas de negocio: `docs/dominio.md`.

## 1. Stack

| Capa               | Elección                                                                            |
| ------------------ | ----------------------------------------------------------------------------------- |
| Runtime y paquetes | Bun (versión fijada en `.bun-version`); Node instalado para Playwright y Prisma CLI |
| Frontend           | TypeScript sin framework, Vite, Tailwind CSS, router propio (History API)           |
| Backend            | NestJS, Prisma 7 con `@prisma/adapter-pg`                                           |
| Datos y acceso     | Supabase: PostgreSQL, Auth (email, Google, GitHub), Storage                         |
| Validación         | Zod, esquemas compartidos                                                           |
| Calidad            | Biome, `tsc --noEmit`, Lefthook                                                     |
| Pruebas            | Vitest, Testing Library + happy-dom, Supertest, Playwright                          |
| Documentación      | JSDoc, TypeDoc, Swagger, Markdown en español                                        |
| CI y despliegue    | GitHub Actions; Vercel (web), Render (API), Supabase (datos). Solo planes gratuitos |

## 2. Arquitectura

```
Navegador (SPA en Vercel)
  |-- inicio de sesión ----------> Supabase Auth (devuelve JWT)
  |-- API REST + JWT ------------> NestJS en Render
                                      |-- Prisma --> PostgreSQL
                                      |-- Storage (justificantes)
```
```
apps/web/src/     router/ store/ api/ auth/ views/ components/ i18n/es.ts
apps/api/src/     modules/{auth,users,departments,budgets,catalogs,requests,settlements,accounting,reports}/
                  common/{guards,pipes,filters}/
apps/api/prisma/  schema.prisma, migrations/, seed.ts
packages/shared/  schemas/ enums/ types/
e2e/              pruebas Playwright
docs/             plan, dominio, decisiones, prompts
```
Patrones: State (ciclos de vida, como tabla de transiciones), Strategy (reembolso, descuento o cuadre), Repository (aísla Prisma), Observer (store del frontend).

## 3. API

| Recurso                                                                                  | Operaciones                                                         |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `/health`                                                                                | Estado, con una consulta a la base de datos                         |
| `/me`                                                                                    | Perfil y roles                                                      |
| `/users`, `/departments`, `/budgets?period&departmentId`, `/document-types`, `/expense-types`, `/parameters` | CRUD de Administrador (lectura de catálogos para el resto)          |
| `/requests`                                                                              | listar por ámbito, crear, ver, editar                               |
| `/requests/:id/{approve,observe,reject,cancel,authorize,deliver}`                        | transiciones                                                        |
| `/settlements`                                                                           | listar, ver (la nueva liquidación tras rechazo es automática)                                |
| `/settlements/:id/lines`                                                                 | añadir, eliminar, subir justificante, asignar presupuesto, rechazar |
| `/settlements/:id/{submit,approve,observe,reject,revert,send,return,authorize}`          | transiciones                                                        |
| `/reports/{requests,settlements,dashboard}`                                              | consultas                                                           |

## 4. Rutas de la SPA

`/login`, `/registro`, `/pendiente`, `/`, `/solicitudes`, `/solicitudes/nueva`, `/solicitudes/:id`, `/liquidaciones`, `/liquidaciones/:id`, `/bandeja`, `/consultas`, `/admin/*`.
Ocultar un botón no es seguridad: la API valida siempre rol, ámbito y estado.

## 5. Seguridad

- El JWT de Supabase se verifica en la API (JWKS). Roles y departamento se leen de la base de datos, no del token.
- Activar RLS en todas las tablas **sin políticas**, para que la clave pública no lea datos por la Data API.
- La clave secreta de Supabase solo existe en la API.
- Mantener la confirmación de email: sin ella, alguien podría registrarse con el correo de otra persona.
- El envío de correo integrado de Supabase es muy limitado: comprobar el registro en vivo pronto y configurar SMTP propio si no llega.
- Usuarios de prueba creados desde la semilla con el email ya confirmado.
- CORS limitado al dominio de la web. En el frontend, nada de `innerHTML` con datos de usuario.

## 6. Pruebas

| Nivel           | Cubre                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unitarias API   | Todas las transiciones válidas e inválidas, saldo, diferencias y límites, asientos                                                                      |
| Unitarias web   | Router, guards, store, formularios, componentes                                                                                                         |
| Integración API | Permisos por rol y ámbito, transacciones (PostgreSQL de servicio en GitHub Actions)                                                                     |
| E2E             | Registro e inicio de sesión; ciclo completo feliz; observación y corrección; rechazo; anulación; descuento y reembolso; acceso denegado; administración |

E2E usa un sustituto local de Supabase y acceso por email (decisión 0018). Google, GitHub y el correo de confirmación se verifican a mano.

## 7. Despliegue

- **Supabase:** proyectos `prod` y `test`. En la API usar la cadena del **session pooler** (la conexión directa suele requerir IPv6).
- **Render:** Bun nativo. Build `bun install --frozen-lockfile && bun run build:api`; migraciones con `prisma migrate deploy`; health check `/health`.
- **Vercel:** build de `apps/web`, con reescritura de todas las rutas a `index.html`.
- **Variables:** `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `WEB_ORIGIN` (API); `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (web). Incluir `.env.example`.
- Render se duerme sin tráfico y Supabase pausa proyectos inactivos: abrir la aplicación antes de la demo.

## 8. Calendario

| Día    | Objetivo                                                 | Hecho cuando                   |
| ------ | -------------------------------------------------------- | ------------------------------ |
| Sáb 5  | Fase 0: monorepo y herramientas                          | CI en verde                    |
| Dom 6  | Fases 1 y 2: datos, acceso, primer despliegue            | Inicio de sesión en producción |
| Lun 7  | Fase 3: solicitudes y administración mínima              | Flujo 0 a 2 probado            |
| Mar 8  | Fase 4: liquidaciones y justificantes                    | Envío, aprobación y devolución |
| Mié 9  | Fase 5: autorización, contabilidad, consultas            | Ciclo completo en producción   |
| Jue 10 | Fase 6: E2E, documentación, ensayo. Sin funciones nuevas | Demo ensayada                  |
| Vie 11 | Presentación                                             |                                |

**Si hay retraso, recortar en este orden:** función de IA; gráficos del cuadro de mando; pantallas de administración secundarias (usar semilla); TypeDoc publicado; estilos. **No recortar:** permisos, flujo completo, pruebas, despliegue, README ni registro de prompts.

**Opcional (solo con el núcleo desplegado):** lectura de justificantes con un LLM para prerrellenar fecha, importe y tipo. Necesita clave de API; revisar su coste.

## 9. Presentación

1. Demo: los cinco perfiles, un ciclo completo, un acceso denegado.
2. Local y pruebas: instalación, `bun run test`, Playwright.
3. Stack y arquitectura.
4. Vibe coding: `CLAUDE.md`, skills, hook y registro de prompts.
5. Deep-dive por alumno: máquina de estados, cierre y contabilización, o autenticación y permisos.

El README debe incluir descripción, instalación local, URLs de producción y la sección de vibe coding.
