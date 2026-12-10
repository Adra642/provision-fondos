# Plan de implementación: Provisión de Fondos / Anticipo de Gastos
## Contexto

Práctica universitaria con exposición el **viernes 11 de diciembre de 2026**. Hoy es sábado 5 por la tarde y el repositorio solo contiene documentación e instrucciones de IA (CLAUDE.md, skills, hook): no hay código, ni `git init`, ni proyectos cloud. Un solo desarrollador, con dedicación "la necesaria" (se planifican ~10–12 h/día). Este plan concreta `docs/plan.md` y `docs/prompts/fases.md` en tareas, archivos, pruebas, criterios de aceptación, pasos manuales y horas, y cierra los huecos de negocio detectados.

Precedencia aplicada: requisitos de la práctica > `docs/dominio.md` > `docs/referencia/proceso-original.md`.

---

## 1. Decisiones tomadas en esta planificación

Se registran en la Fase 0 como `docs/decisiones/NNNN-*.md` y se actualiza `docs/dominio.md` para que siga siendo la fuente de verdad.

| #   | Tema                                                   | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Saldo al autorizar solicitud (1→5)                     | `SUMA(imp_desglose + imp_ampliacion − imp_utilizado)` de las líneas activas del departamento del solicitante, año en curso, **≥ importe** (cambia el ">" de dominio.md). Línea elegida = dato informativo y valor por defecto al imputar.                                                                                                                                                                                                                                           |
| D2  | Asientos al autorizar liquidación                      | Haber `cuenta_anticipo` = importe solicitud; Debe `tipo_gasto.cuenta_contable` por cada gasto activo; Debe `cuenta_tesoreria` (parámetro nuevo) por cada devolución activa; diferencia contra `cuenta_personal`: Haber si reembolso, Debe si descuento. El asiento siempre cuadra. Devoluciones sin tipo de gasto ni línea presupuestaria.                                                                                                                                          |
| D3  | Rechazo de documentos (detalle est=1)                  | Solo Control de Gestión, con la liquidación en 6. Irreversible; queda fuera de cálculos.                                                                                                                                                                                                                                                                                                                                                                                            |
| D4  | Nueva liquidación tras rechazo                         | **Automática**: los rechazos 5→4 y 6→4 crean en la misma transacción una liquidación nueva en 0 (creador = solicitante). Índice único parcial: una sola liquidación no rechazada por solicitud. Se elimina el endpoint "crear tras rechazo" de plan.md.                                                                                                                                                                                                                             |
| D5  | IVA                                                    | El usuario introduce total e IVA; `0 ≤ iva ≤ total`; IVA forzado a 0 si `flg_iva = false`. Presupuesto, diferencia y asientos usan el **total**.                                                                                                                                                                                                                                                                                                                                    |
| D6  | Justificante                                           | **Opcional** por documento (PDF/JPG/PNG ≤ 5 MB). Para enviar basta un documento activo.                                                                                                                                                                                                                                                                                                                                                                                             |
| D7  | Plazos                                                 | `fecha_max_gasto = fecha_entrega + dias_gasto`; `fecha_max_liquidacion = fecha_max_gasto + dias_extra_liquidacion`, calculadas en 5→2. Antes se muestran estimadas desde `fecha_necesidad`. "Vencida" = hoy > fecha_max_liquidacion con la liquidación aún en 0 o 3 (AREA). Solo marca, no bloquea.                                                                                                                                                                                 |
| D8  | Edición de solicitud                                   | El solicitante edita en 0 (sigue en 0) y en 3 (pasa a 0).                                                                                                                                                                                                                                                                                                                                                                                                                           |
| D9  | Departamento sin responsable                           | Crear solicitud → 422 con motivo.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| D10 | Ámbito de lectura (listas, consultas, cuadro de mando) | Unión de los roles de la persona: **Usuario General** lo suyo · **Responsable** solicitudes de su departamento (todas, ya que nacen pendientes de aprobación) y liquidaciones de su departamento salvo las que están en 0 · **Control de Gestión** solicitudes en 1, 5, 2 y liquidaciones que han llegado a Control (1, 6, 2, 3‑CONTROL y 4 rechazadas desde 6) · **Tesorería** solicitudes en 5 y 2 · **Administrador** todo. Implementado en una única función `ReadScopePolicy`. |
| D11 | BD local para integración                              | Postgres 17 en contenedor (`compose.yaml`, Podman/Docker). CI: servicio Postgres de GitHub Actions. E2E: proyecto Supabase `test`.                                                                                                                                                                                                                                                                                                                                                  |

## 2. Supuestos menores (se aplican salvo objeción; también van a decisiones)

- S1. Persona inactiva (`est_persona = 1`) → pantalla "cuenta inactiva", sin acceso. Sin departamento → "pendiente de alta".
- S2. Primer acceso autenticado (`GET /me`): si existe persona activa con ese email sin vínculo, se vincula; si no, se crea persona sin departamento (Pendiente). Reingreso: el Administrador crea persona nueva y traslada `auth_user_id`.
- S3. El aprobador/autorizador se resuelve en el momento de la acción (si cambia el responsable, la bandeja cambia).
- S4. Un Usuario General de CONTROL DE GESTION es aprobado y autorizado por la misma persona (responsable de CG). Aceptado.
- S5. El Administrador semilla (departamento CG, no responsable) es también Usuario General.
- S6. Fechas `date` y "año en curso" calculados en zona `Europe/Madrid`.
- S7. Dinero viaja en JSON como **string** decimal (`"123.45"`), validado con Zod; en API `Prisma.Decimal`; en web solo se formatea.
- S8. La imputación de líneas de Control de Gestión viaja en el cuerpo de `authorize` (prerrellenada con la línea elegida en la solicitud), todo en una transacción.
- S9. Sin contabilización en la entrega (5→2): todos los asientos se generan al autorizar la liquidación.

## 3. Contradicciones detectadas (resueltas por precedencia)

| Tema                                           | proceso-original                       | Se aplica (dominio.md)                                                 |
| ---------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| Responsable crea solicitudes en nombre de otro | Sí, auto‑aprobada                      | No puede crear                                                         |
| Presupuesto al registrar                       | Se descuenta (reserva)                 | Sin reserva; se consume al autorizar la liquidación                    |
| Estados de solicitud                           | 0–4; 1→2 o 4                           | 0–6 con 5 Autorizada y 6 Anulada; 1→5 solo                             |
| Estados de liquidación                         | 1 Autorizada, 2 Aprobada               | **1 Aprobada, 2 Autorizada**, más 5 y 6 (ojo al explicarlo en la demo) |
| Cierre                                         | Σ total ≥ importe, con exceso limitado | Diferencia en ±límite: descuento por nómina o reembolso                |
| Responsable ve liquidaciones en 0 y 3          | Sí                                     | Las ve desde 5 (D10)                                                   |
| Saldo al autorizar                             | "mayor que"                            | **≥** (D1, decisión del usuario sobre dominio.md)                      |
| `clave_persona`                                | En PERSONA                             | La gestiona Supabase Auth                                              |

## 4. Riesgos y mitigaciones

| Riesgo                                                                                                     | Mitigación                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Calendario muy justo (≈62 h en 5,5 días)                                                                   | Orden de recorte de plan.md §8; "hecho" diario medible; F6 sin funciones nuevas                                                 |
| Prisma 7 (generador `prisma-client`, `prisma.config.ts`, adaptador `@prisma/adapter-pg`) + NestJS CommonJS | Spike de 1 h al inicio de F1: generar cliente con `moduleFormat = "cjs"` y arrancar Nest con una consulta. Sin APIs de Prisma 8 |
| NestJS sobre Bun (metadatos de decoradores)                                                                | Compilar con `nest build`/SWC y ejecutar el JS compilado; Vitest con `unplugin-swc`                                             |
| Render y Bun                                                                                               | Probar el despliegue en F2 (no al final). Plan B: `Dockerfile` con imagen `oven/bun`                                            |
| Correo de confirmación de Supabase limitado                                                                | Probar registro real en F2; si no llega, SMTP propio (Resend/Brevo gratis)                                                      |
| Verificación JWT por JWKS requiere claves asimétricas en Supabase                                          | Confirmar "JWT signing keys" en el panel (paso manual F2); `jose.createRemoteJWKSet`                                            |
| RLS: la Data API expone `public`                                                                           | `ENABLE ROW LEVEL SECURITY` en todas las tablas, incluida `_prisma_migrations`; prueba que la clave pública no lee nada         |
| Concurrencia sobre una línea presupuestaria                                                                | `SELECT … FOR UPDATE` ordenado por PK dentro de la transacción; prueba de integración con dos autorizaciones simultáneas        |
| E2E de registro con confirmación de email                                                                  | En el proyecto `test`, el fixture confirma el usuario con la API admin (clave secreta solo en el entorno E2E/CI)                |
| Render duerme y Supabase pausa                                                                             | Abrir web y `/health` 15 min antes de la demo; enlace de "despertar" en el README                                               |
| No hay repo git ni GitHub todavía                                                                          | Paso manual en F0 (Lefthook y CI lo necesitan)                                                                                  |

---

## 5. Fases

Convenciones comunes a todas las fases: aplicar el skill `verify` antes de cada commit; commits pequeños en inglés; al final de cada fase, skill `prompt-log` (registro.md + decisiones). Las rutas son representativas: se sigue el patrón module/controller/service/repository/spec de `api-module` y view+test de `spa-view`.

### Fase 0 — Base del proyecto · sáb 5 · **6 h**

**Tareas**

1. Documentación de decisiones: `docs/decisiones/0001-saldo-autorizacion.md` … `0011-*` (D1–D11, S1–S9) y actualizar `docs/dominio.md` (D1 "≥", D2 parámetro `cuenta_tesoreria`, D4, D7, D10) y `docs/plan.md` §3 (endpoints) y §6.
2. `git init`, `.gitignore` (incluye `.env*` salvo `.env.example`), `.bun-version` (1.4.0).
3. Bun workspaces: `package.json` raíz con scripts `dev`, `check`, `typecheck`, `test`, `test:e2e`, `build`, `build:api`, `build:web`, `db:migrate`, `db:seed`.
4. `tsconfig.base.json` estricto; tsconfig por paquete (API con `experimentalDecorators` y `emitDecoratorMetadata`).
5. `biome.json` (`unsafeParameterDecoratorsEnabled`; `useImportType` desactivado en `apps/api`).
6. `packages/shared`: Zod, `src/index.ts`, un esquema de ejemplo + test.
7. `apps/api`: NestJS mínimo con `GET /health` (sin BD aún), Vitest + `unplugin-swc`, Supertest.
8. `apps/web`: Vite + Tailwind, `src/main.ts`, `src/i18n/es.ts`, Vitest + happy-dom + Testing Library.
9. `e2e/`: Playwright con una prueba que abre la home.
10. `compose.yaml` (Postgres 17), `lefthook.yml` (pre-commit: check + typecheck), `.github/workflows/ci.yml` (check, typecheck, test con servicio Postgres, build; E2E en job aparte con secretos).
11. `.env.example` raíz y por app con las variables de plan.md §7.

**Archivos**: `package.json`, `bun.lock`, `.bun-version`, `biome.json`, `tsconfig.base.json`, `lefthook.yml`, `compose.yaml`, `.github/workflows/ci.yml`, `.env.example`, `apps/{api,web}/package.json`, `apps/api/{nest-cli.json,vitest.config.ts,src/main.ts,src/app.module.ts,src/health/*}`, `apps/web/{index.html,vite.config.ts,vitest.config.ts,src/main.ts,src/i18n/es.ts}`, `packages/shared/src/*`, `e2e/{playwright.config.ts,smoke.spec.ts}`, `docs/decisiones/*`.
**Pruebas**: una unitaria por paquete; Supertest de `/health`; Playwright smoke.
**Aceptación**: `verify` pasa en local; CI en verde en GitHub; `bun run dev` levanta web y API.
**Manual (tú)**: crear repo en GitHub y hacer el primer push; instalar Podman/Docker y `podman compose up -d`; `bunx playwright install`.

### Fase 1 — Datos · dom 6 (mañana) · **6 h**

**Tareas**

1. Spike Prisma 7 + Nest (ver riesgos).
2. `schema.prisma` completo según dominio §5 con modelos en inglés y `@@map/@map` al español; `Decimal(12,2)`; enums como `SmallInt` con constantes en `packages/shared/src/enums` (códigos 0–6 de dominio); claves compuestas de líneas presupuestarias; `observacion` e `historial_estado` polimórficos (`entidad`, `id_entidad`); `parametro` clave/valor; `persona.email` único entre activos (índice parcial en SQL).
3. Migración inicial + SQL manual: RLS en todas las tablas (sin políticas), índice parcial "una liquidación no rechazada por solicitud", índice parcial de email activo, `CHECK` de importes ≥ 0.
4. `PrismaService` (adaptador pg) y `GET /health` con `SELECT 1`.
5. `seed.ts` (idempotente): departamentos sin responsable → personas → asignar responsables; Administrador en CG; tipos de documento 1/2/3 (con `es_devolucion`); tipos de gasto con cuenta y descripción por defecto; desgloses, líneas y presupuesto del año en curso; parámetros (`max_dias_gasto=30`, `dias_extra_liquidacion=10`, `limite_diferencia=100`, `cuenta_anticipo`, `cuenta_personal`, `cuenta_tesoreria`); usuarios de Supabase Auth confirmados con contraseña de `SEED_PASSWORD` (si hay `SUPABASE_SECRET_KEY`; en integración local se omite Auth).
6. `docs/modelo-datos.md` con diagrama Mermaid ER.

**Archivos**: `apps/api/prisma/{schema.prisma,migrations/0001_init/migration.sql,seed.ts}`, `apps/api/prisma.config.ts`, `apps/api/src/prisma/{prisma.module.ts,prisma.service.ts}`, `packages/shared/src/enums/*.ts`, `docs/modelo-datos.md`.
**Pruebas**: integración contra Postgres local: migración aplica, semilla idempotente (dos ejecuciones), índice único parcial rechaza segunda liquidación activa, `/health` 200 con BD.
**Aceptación**: `bun run db:migrate && bun run db:seed` en local sin errores; cada departamento tiene responsable de su propio departamento; diagrama en docs.
**Manual (tú)**: crear proyectos Supabase `prod` y `test` (región UE); copiar cadena del **session pooler**, URL, clave publicable y secreta a `.env` locales; ejecutar `prisma migrate deploy` + semilla contra `test` y `prod`.

### Fase 2 — Acceso y despliegue · dom 6 (tarde) · **9 h**

**Tareas**

1. API: `JwtAuthGuard` global (JWKS de Supabase con `jose`), decorador `@CurrentUser`, `RolesService.resolve(persona)` (única función que deriva roles de dominio §1), `@Roles()` + `RolesGuard`, `ReadScopePolicy` (D10), filtro de errores (403/404/409/422 con cuerpo uniforme), pipe Zod.
2. `GET /me` con vinculación/creación de persona (S2) y roles.
3. CORS limitado a `WEB_ORIGIN`; Swagger en `/docs`.
4. Web: router propio (History API, interceptación de enlaces, parámetros, guards por rol), store Observer, cliente HTTP tipado (adjunta JWT, maneja 401/403), `auth/` con Supabase JS (email+contraseña, Google, GitHub, registro, recuperar sesión, salir), vistas `/login`, `/registro`, `/pendiente`, `/` (inicio por rol), layout con navegación por rol.
5. Despliegue: `vercel.json` (rewrite a `index.html`), `render.yaml` (build, `prisma migrate deploy`, health check), documentación de variables.

**Archivos**: `apps/api/src/auth/{jwt.guard.ts,roles.guard.ts,roles.decorator.ts,current-user.decorator.ts,roles.service.ts,read-scope.policy.ts}`, `apps/api/src/me/*`, `apps/api/src/common/{filters,pipes}/*`, `apps/web/src/{router,store,api,auth}/*`, `apps/web/src/views/{login,register,pending,home}.ts`, `apps/web/src/components/layout.ts`, `vercel.json`, `render.yaml`.
**Pruebas**: unitarias de `RolesService` (cada rol de dominio §1, Pendiente, inactivo, admin), `ReadScopePolicy`; Supertest: sin token 401, token inválido 401, Pendiente 403 en rutas de negocio, `/me` correcto (JWT firmado por clave de prueba inyectada); web: router (navegación sin recarga, 404, guards redirigen), store, formulario de login (validación, errores).
**Aceptación**: inicio de sesión con email en **producción** (Vercel → Render → Supabase); cuenta nueva ve "pendiente de alta"; ruta de otro rol redirige y la API devuelve 403.
**Manual (tú)**: en Supabase activar claves de firma JWT asimétricas, confirmación de email, URLs de redirección (localhost y Vercel); crear apps OAuth en Google Cloud y GitHub y pegar client id/secret en Supabase; crear servicio en Render y proyecto en Vercel desde el repo y cargar variables; probar un registro real (si no llega el correo, configurar SMTP); guardar secretos de CI en GitHub.

### Fase 3 — Solicitudes y administración mínima · lun 7 · **11 h**

**Tareas** (skills `workflow-transition`, `api-module`, `spa-view`)

1. `packages/shared`: esquemas de solicitud (crear/editar: importe entero positivo, línea, fecha_necesidad, días ≤ máximo — el máximo se comprueba también en servicio con el parámetro), observación, transición.
2. Dominio: `requestTransitions` (tabla única from/to/actor/condición de dominio §2) y `canTransition()`; `BudgetAvailabilityPolicy` (D1).
3. `RequestsRepository`/`Service`: crear (D9, rol Usuario General), editar (D8), transiciones `approve`, `observe` (observación obligatoria, 3→3), `reject`, `cancel`, `authorize` (saldo; si falla 422 con motivo y queda en 1), `deliver` (fecha entrega, D7, crea liquidación 0) — cada una en transacción con re-lectura `FOR UPDATE`, `historial_estado` y observación; 403/409/422 según skill.
4. Controlador `/requests` + `/requests/:id/{approve,observe,reject,cancel,authorize,deliver}`, listado filtrado por `ReadScopePolicy` y por "bandeja" (pendientes de mi acción).
5. Admin mínimo: `/users` (asignar departamento, admin, activar/desactivar, datos de identidad, traslado de acceso por reingreso), `/departments` (CRUD, responsable debe pertenecer al departamento), `/budgets` (líneas por departamento/año: importe, ampliación, estado del periodo).
6. Web: `/solicitudes`, `/solicitudes/nueva`, `/solicitudes/:id` (detalle, historial, observaciones, acciones según estado y rol), `/bandeja`, `/admin/usuarios`, `/admin/departamentos`, `/admin/presupuestos`. Componentes: tabla, formulario, badge de estado, diálogo de observación, formato de moneda.

**Archivos**: `packages/shared/src/schemas/{request,observation,admin}.ts`, `apps/api/src/modules/requests/{requests.module,controller,service,repository,transitions,*.spec}.ts`, `apps/api/src/modules/budgets/budget-availability.policy.ts`, `apps/api/src/modules/{users,departments,budgets}/*`, `apps/api/src/common/history/*`, `apps/web/src/views/requests/*`, `apps/web/src/views/inbox.ts`, `apps/web/src/views/admin/*`, `apps/web/src/components/*`.
**Pruebas**: unitarias de toda la tabla (cada transición válida, cada origen prohibido, actor equivocado), saldo (igual = válido, 0,01 menos = 422, solo líneas activas del año y departamento); integración Supertest de permisos por rol y ámbito (responsable de otro departamento 403, responsable no puede crear, Usuario General no aprueba, Tesorería no autoriza) y de 5→2 creando la liquidación en la misma transacción; web: formulario de solicitud, acciones visibles por estado.
**Aceptación**: flujo 0→3→0→1→5→2 completo en local y producción; anulación y rechazo finales; saldo insuficiente muestra motivo.
**Manual (tú)**: probar el flujo con los 5 perfiles sembrados en producción.

### Fase 4 — Liquidaciones y justificantes · mar 8 · **11 h**

**Tareas**

1. Shared: esquemas de documento (fecha, tipo de documento, total con 2 decimales > 0, IVA D5, tipo de gasto obligatorio salvo devolución, descripción con valor por defecto del tipo de gasto).
2. `settlementTransitions` (dominio §3, con `origen_observacion` AREA/CONTROL) y servicio: `submit` (≥1 documento activo), `approve` (fecha/hora/aprobador), `observe` (AREA o CONTROL según actor), `reject` (5→4 y 6→4 crean nueva liquidación, D4), `revert` (1→0), `send` (1→6), `resend` (3‑CONTROL→6), `return` (3‑CONTROL→0); edición por el solicitante en 3‑AREA → 0.
3. Documentos: añadir/eliminar solo en 0 o 3‑AREA por el solicitante; no eliminar rechazados; rechazar documento (D3, CG en 6).
4. Justificantes: subida por la API (multipart, 5 MB, PDF/JPG/PNG comprobando firma de bytes), bucket privado, ruta `liquidaciones/{id}/{detalle}-{uuid}.{ext}`, descarga mediante URL firmada de corta duración con control de ámbito.
5. Web: `/liquidaciones`, `/liquidaciones/:id` (documentos, totales provisionales, subida, acciones por estado y rol, aviso de "vencida"), bandeja ampliada.

**Archivos**: `packages/shared/src/schemas/settlement.ts`, `apps/api/src/modules/settlements/{module,controller,service,repository,transitions,lines.service,*.spec}.ts`, `apps/api/src/modules/storage/{storage.service,file-type.ts}`, `apps/web/src/views/settlements/*`, `apps/web/src/components/file-upload.ts`.
**Pruebas**: unitarias de cada transición válida e inválida (incluido origen de la observación), reglas de documentos (añadir en 6 → 409, borrar rechazado → 409), IVA (flg_iva false con IVA > 0 → 422); integración: rechazo crea nueva liquidación y el índice impide dos activas, subida >5 MB y tipo falso rechazados, otro usuario no descarga justificante ajeno (403); web: formulario de documento y subida.
**Aceptación**: envío, aprobación, observación (AREA y CONTROL), reversión, envío a CG, devolución y rechazo funcionando en producción.
**Manual (tú)**: crear bucket privado `justificantes` en ambos proyectos Supabase (o confirmar que lo crea la semilla).

### Fase 5 — Cierre, contabilidad, consultas y catálogos · mié 9 · **11 h**

**Tareas**

1. `SettlementClosingCalculator` (dominio §4: solo documentos activos; gastos, devoluciones, diferencia).
2. Strategy de ajuste: `BalancedStrategy`, `PayrollDeductionStrategy`, `ReimbursementStrategy` + selector por diferencia y `limite_diferencia` (fuera de ±límite → 422).
3. `authorize` en una transacción: validar imputación (S8: líneas del departamento del solicitante, año en curso, presupuesto activo), bloquear filas `FOR UPDATE` ordenadas, comprobar saldo por línea (igual válido), incrementar `imp_utilizado`, asignar campos de imputación al detalle, generar asientos (D2) y `ajuste_liquidacion`, historial.
4. Reportes `/reports/{requests,settlements,dashboard}`: totales por estado, departamento y línea; reembolsos y descuentos; ejecutado/en curso/observado/anulado; filtros por fechas; todo con `ReadScopePolicy`.
5. Admin: `/document-types`, `/expense-types`, `/parameters`; vistas `/admin/catalogos`, `/admin/parametros`.
6. Web: pantalla de autorización de CG (imputación por documento, rechazo de documento, resumen de cierre y ajuste), `/consultas` (tablas filtrables) y cuadro de mando (tarjetas; gráficos solo si sobra tiempo).

**Archivos**: `apps/api/src/modules/settlements/closing/{calculator,adjustment.strategy,strategies/*}.ts`, `apps/api/src/modules/accounting/{module,service,repository,*.spec}.ts`, `apps/api/src/modules/reports/*`, `apps/api/src/modules/catalogs/*`, `apps/api/src/modules/parameters/*`, `apps/web/src/views/{reports,dashboard}/*`, `apps/web/src/views/settlements/authorize.ts`, `apps/web/src/views/admin/{catalogs,parameters}.ts`.
**Pruebas**: límites exactos −100 (descuento), −100,01 (422), 0 (cuadra), 100 (reembolso), 100,01 (422); documentos rechazados excluidos; devoluciones no consumen presupuesto; asiento cuadrado en los tres casos; saldo de línea igual válido y 0,01 menos 422; **concurrencia**: dos autorizaciones simultáneas sobre la misma línea, solo una pasa si el saldo no da para ambas; reportes respetan ámbito por rol.
**Aceptación**: ciclo completo en producción terminando en descuento y en reembolso, con asientos visibles; consultas y cuadro de mando por rol.
**Manual (tú)**: revisar con criterio contable el asiento generado en los tres casos.

### Fase 6 — E2E, documentación y ensayo · jue 10 · **9 h** · sin funciones nuevas

**Tareas**

1. E2E (skill `testing`, proyecto `test`): registro + inicio de sesión (confirmación vía API admin en fixture); ciclo feliz completo; observación y corrección (solicitud y liquidación); rechazo (solicitud y liquidación con nueva liquidación automática); anulación; descuento y reembolso; acceso denegado (UI y API); administración (asignar departamento a un pendiente).
2. JSDoc en exportados, Swagger completo, TypeDoc (`docs/api/` generado, opcional publicar).
3. README en español: descripción y características, instalación local paso a paso (Bun, Podman, `.env`, migrar, sembrar, `dev`, tests), URLs de producción (web, API, Swagger), arquitectura, sección Vibe Coding (CLAUDE.md, skills, hook, registro de prompts, decisiones, prompts clave).
4. Revisión de seguridad: secretos fuera del repo y del registro de prompts, RLS, CORS, ningún `innerHTML` con datos (búsqueda), permisos de cada endpoint (tabla en docs).
5. Ensayo de la demo con guion (plan.md §9) y deep-dive preparado.

**Archivos**: `e2e/{fixtures/*,auth.spec.ts,happy-path.spec.ts,observations.spec.ts,rejections.spec.ts,cancel.spec.ts,adjustments.spec.ts,access-denied.spec.ts,admin.spec.ts}`, `README.md`, `typedoc.json`, `docs/permisos.md`, `docs/demo.md`.
**Aceptación**: `verify` + `bun run test:e2e` en verde en local y CI; README completo; demo ensayada de principio a fin en producción.
**Manual (tú)**: comprobar a mano Google y GitHub en producción; ensayar la exposición; revisar `docs/prompts/registro.md` (sin secretos ni datos personales).

### Viernes 11

Despertar Render y Supabase 15 min antes; tener `bun run test` y Playwright listos en local; presentación.

---

## 6. Calendario y horas

| Día       | Fase    | Horas    | Hecho cuando                                        |
| --------- | ------- | -------- | --------------------------------------------------- |
| Sáb 5     | F0      | 6        | CI en verde                                         |
| Dom 6     | F1 + F2 | 15       | Inicio de sesión en producción                      |
| Lun 7     | F3      | 11       | Flujo de solicitud 0→2 en producción                |
| Mar 8     | F4      | 11       | Liquidación enviada, aprobada, devuelta y rechazada |
| Mié 9     | F5      | 11       | Ciclo completo con ajuste y asientos en producción  |
| Jue 10    | F6      | 9        | Demo ensayada, E2E en verde                         |
| **Total** |         | **63 h** |                                                     |

Recorte si hay retraso (de plan.md): IA → gráficos del cuadro de mando → admin secundaria (catálogos/parámetros por semilla) → TypeDoc publicado → estilos. **No se recorta**: permisos, flujo completo, pruebas, despliegue, README, registro de prompts. Opcional IA (lectura de justificantes con LLM) solo si F5 termina antes del miércoles noche.

## 7. Cobertura de los requisitos de la práctica

| Requisito                                                     | Dónde                                                                                                                  |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Registro, inicio de sesión                                    | F2 (Supabase Auth email) + E2E F6                                                                                      |
| Roles Administrador / estándar y permisos estrictos           | F2 (`RolesService`, guards, `ReadScopePolicy`), F3–F5 (rol+ámbito+estado por acción), pruebas de permisos en cada fase |
| SPA pura con History API y router propio                      | F2 (router + guards), vistas F3–F5                                                                                     |
| Frontend TS nativo + Tailwind                                 | F0/F2                                                                                                                  |
| Backend independiente + BD real                               | NestJS + Prisma + Supabase Postgres (F0–F1)                                                                            |
| Tests unitarios backend y frontend                            | Todas las fases (Vitest)                                                                                               |
| Tests E2E de flujos clave                                     | F0 smoke, F6 suite completa                                                                                            |
| Vibe coding documentado                                       | CLAUDE.md, skills, hook, `registro.md`, `docs/decisiones/`, prompt-log en cada fase, README F6                         |
| GitHub                                                        | F0                                                                                                                     |
| Despliegue BD + backend + frontend                            | Supabase / Render / Vercel desde F2                                                                                    |
| README con 4 apartados                                        | F6                                                                                                                     |
| Opcional OAuth2 externo                                       | F2 (Google, GitHub)                                                                                                    |
| Opcional IA                                                   | Solo si sobra tiempo                                                                                                   |
| Exposición (demo, local+tests, stack, vibe coding, deep-dive) | F6 ensayo, `docs/demo.md`                                                                                              |

## 8. Verificación global

- Cada fase: `bun run check`, `typecheck`, `test`, `build`; `test:e2e` cuando cambia un flujo.
- Integración contra Postgres en contenedor (local) y servicio Postgres (CI).
- Comprobación manual en producción al final de F2, F3, F4, F5 con los cinco perfiles sembrados.
- Comprobación de que la clave publicable no lee tablas por la Data API (RLS).
