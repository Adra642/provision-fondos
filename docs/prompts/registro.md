# Registro de prompts y decisiones

## Planificación (4 y 5 de diciembre, asistente Claude)

- Definición de requisitos mediante preguntas y respuestas.
- Decisiones: Bun, Vite, Zod, Biome, Prisma, Playwright, Vercel/Render/Supabase.
- Negocio: sin reserva de presupuesto; solo el responsable de área rechaza solicitudes; los responsables no crean solicitudes; Supabase Auth guarda las contraseñas.

## Desarrollo

El hook de `.claude/hooks/log-prompt.ts` añade aquí cada prompt. Revisa que no contengan secretos antes de cada commit.

### 2026-12-05T17:03:50.659Z

> <pasted_content id="74a8">
> # Prompt de planificación (Claude Code, modo plan)
>
> > Lee CLAUDE.md, docs/dominio.md, docs/plan.md, docs/prompts/fases.md y los dos archivos de docs/referencia/. No escribas código todavía.
> >
> > Crea un plan de implementación detallado para entregar el 11 de diciembre de 2026, con un solo desarrollador. Para cada fase indica: tareas en orden, archivos que se crean, pruebas, criterios de aceptación, pasos manuales que debo hacer yo y estimación de horas.
> >
> > Precedencia: los requisitos de la práctica son obligatorios; para las reglas de negocio manda docs/dominio.md sobre proceso-original.md. Señala contradicciones, huecos, supuestos y riesgos, y pregúntame antes de decidirlos. Comprueba que todos los requisitos de la práctica quedan cubiertos.
> >
> > Cuando apruebe el plan, guárdalo en docs/plan-implementacion.md y no empieces a implementar hasta que te lo pida.
> > </pasted_content id="74a8">
>

### 2026-12-05T18:02:06.199Z

> empieza la Fase 0 los 2 cosas finales estan bien

### 2026-12-05T18:14:14.487Z

> typescript version is fine, about the docs make the necessary changes according the questions, the skills files are fine add them to the repo, ask me more questions if needed, if not make commits and open a pr and merge it to main in this gh repo git@github.com:Adra642/provision-fondos.git, there is a commit in main but that are not important, override if needed

## Prompts recuperados (sesión del 5 y 6 de diciembre)

El hook no registró estos prompts. Se recuperaron de la transcripción de la sesión de Claude Code y se muestran sin cambios, en orden cronológico, tras el tercer prompt registrado.

### 2026-12-05T18:18:12.055Z

> Now start the stage 1, ask me if you need some actions before or any question

### 2026-12-05T18:31:28.642Z

> Where i can find the supabase values you need?

### 2026-12-05T18:38:52.397Z

> supabase url and vite supabase url are the same?, i add everything to the .env confirm, create the .env for testing and ask me what else do you need before the next stage

### 2026-12-05T18:45:06.185Z

> yes thats the prod supabase, open pr and merge to main then tell me the needed for start stage 2

### 2026-12-06T00:25:34.366Z

> In JWT Keys i see an ECC Key, i changed the URL in authentication part and email option is enabled. Give me the steps to configure the OAuth, are these free tier? the .env test im going to do it when necessary not yet. I already have a Render an a Vercel account

### 2026-12-06T00:47:47.693Z

> Where i should run the db commands? GH Oauth is set, in Google i set the app name and the email, but i cannot see the scope. Give me the steps also tu create the Vercel project

### 2026-12-06T01:06:50.003Z

> https://provision-fondos.vercel.app/ this is the vercel url i set this in GH also, but on Google i cannot find that option

### 2026-12-06T01:08:27.253Z

> where can i set the url on google? yes i have executed the db commands and the users exist on supabase

### 2026-12-06T01:22:13.246Z

> Yes open a merge the pr, then i configure render because render.yml is not on the repo yet

### 2026-12-06T01:31:36.524Z

> Remove the public framework prefix to keep this value private. Public prefixes expose values to the browser. If that’s safe, change the variable to Config. vercel sends this message when i try to change the url value. This is the render url https://provision-fondos-api.onrender.com

### 2026-12-06T01:34:07.276Z

> vercel doesnt let me change the url

### 2026-12-06T01:35:52.290Z

> in type should i choose config or secret?

### 2026-12-06T01:41:39.238Z

> redeploy is done, i test the login with the seed user mail and with google oauth and it works correctly

### 2026-12-06T01:42:07.834Z

> yes start stage 3

### 2026-12-06T01:55:07.346Z

> yes open the pr and merge it to main, is the password the same on all the mails?

### 2026-12-06T13:10:01.104Z

> whats the current project status?

### 2026-12-06T14:12:27.612Z

> the prompt log only saved few of the prompts and not the others, is there a way to recover this claude session?

### 2026-12-06T14:13:19.115Z

> yes, go ahead and recover them

### 2026-12-06T15:25:13.336Z

> i tested the requests process and it works, if theres something missing and you need questions let me know, if not start phase 4

### 2026-12-06T15:38:57.565Z

> for db testing use podman that is available on system, for further db testing use that, give me the steps for create the bucket on supabase project, the justificantes are optional or required for the proccess? confirm that.

### 2026-12-06T15:52:33.348Z

> how would you validate if the documents date fall in the request spending window? at the moment keep bandeja closed for the general user

### 2026-12-06T15:54:06.363Z

> Apply option B

### 2026-12-06T15:57:00.674Z

> yes commit the remaining open pr and merge

### 2026-12-06T16:04:31.140Z

> The bucket is created, and the urls are set on render

### 2026-12-06T16:05:13.517Z

> start phase 5

### 2026-12-06T17:46:38.322Z

> Give me the steps to test locally

### 2026-12-06T18:38:57.916Z

> push it, open the PR and merge

### 2026-12-08T17:49:12.059Z

> whats the current status?

### 2026-12-08T18:15:50.264Z

> 
> 
> <pasted_content id="42de">
> # Requerimientos de Corrección y Mejoras (QA / Bugfixes)
> 
> A continuación se detallan los ajustes funcionales, de seguridad y de entorno requeridos para el sistema:
> 
> ---
> 
> ### 1. Permisos y Control de Acceso (RBAC)
> * **Restricción de creación para Administradores:** El usuario con rol **Admin** no debe tener acceso ni permisos para ejecutar la acción **"Nueva Solicitud"**.
> * **Control de acceso por ID (IDOR) en Solicitudes:** Actualmente, al modificar manualmente el parámetro `ID` de una solicitud en la URL o petición, el sistema permite visualizar solicitudes ajenas. Se debe validar que el usuario autenticado tenga permisos para ver dicha solicitud antes de renderizar la información.
> 
> ---
> 
> ### 2. Autenticación y Formulario de Login
> * **Validación de espacios en blanco:** Los campos de inicio de sesión (usuario/correo y contraseña) no deben aceptar espacios en blanco (ni al inicio, ni al final, ni cadenas compuestas únicamente por espacios).
> * **Visibilidad de contraseña:** Agregar un botón o ícono (*"Mostrar / Ocultar"*) en el campo de contraseña para permitir al usuario visualizar el texto ingresado.
> 
> ---
> 
> ### 3. Flujo de Solicitudes y Observaciones
> * **Visualización de observaciones al editar:** Cuando un usuario con rol **Usuario** visualiza una solicitud en estado **"Observada"** y selecciona **"Editar"** para dar **"Respuesta a Observación"**, el sistema debe mostrar el texto de la observación realizada previamente dentro de la vista/formulario de edición para que sirva de referencia.
> * **Validación de cuadre para envío a aprobación:** El sistema actualmente permite enviar una solicitud a aprobación incluso existiendo una diferencia de montos (ej. 4.500 €). Se debe bloquear el envío si la diferencia no es exactamente **0,00 €**.
> 
> ---
> 
> ### 4. Módulo de Liquidaciones y Documentos
> * **Visibilidad de importe en listado:** En la vista de lista de **Liquidaciones**, la columna correspondiente al **importe** debe ser visible correctamente.
> * **Registro y visualización del número de documento:** Se debe solicitar el **número de documento** en el formulario de creación/edición para posteriormente mostrarlo dentro del apartado **"Documentos"** en la vista de detalle.
> * **Validación estricta de monto a liquidar:** El sistema no debe permitir realizar una liquidación por un monto mayor ni menor al monto solicitado. La liquidación solo debe proceder si el importe coincide de manera exacta con el **monto solicitado**.
> 
> ---
> 
> ### 5. Administración de Presupuestos
> * **Carga de información bajo demanda (filtro + botón):** En el módulo de **Administración de Presupuestos**, el usuario debe seleccionar tanto el **Año** como el **Departamento** y pulsar el botón de consulta/búsqueda para que se cargue y muestre la información y los campos correspondientes.
> 
> ---
> 
> ### 6. Módulo de Consultas y Reportes
> * **Exclusión de registros rechazados en resúmenes:** En el apartado de **Consultas**, dentro de los resúmenes de **solicitudes y liquidaciones por departamento y partida**, se deben calcular y mostrar únicamente los datos de los registros que **no** se encuentren en estado **"Rechazada"**.
> 
> ---
> 
> ### 7. Base de Datos y Entorno de Desarrollo (Seed / Reset)
> * **Script manual de reinicio de BD:** Implementar un script o comando a nivel de código que permita restablecer la base de datos a su estado inicial (conservando únicamente los usuarios base) para ser ejecutado de forma manual cuando se requiera.
> * **Datos semilla (Seeds) más realistas:** Actualizar los datos iniciales de los usuarios para asignarles nombres reales/realistas en lugar de nombres genéricos de prueba.
> * **Actualización de contraseña por defecto:** Modificar la contraseña predeterminada generada en el *seed* para los usuarios iniciales, reemplazando la actual (`Seed-local-1234`) por una nueva credencial definida en la configuración.
> </pasted_content id="42de">
> 
>  take in account this bugs and changes and make a plan to fix them

### 2026-12-08T18:17:11.736Z

> <task-notification>
> <task-id>a9658d3c1871ad1f5</task-id>
> <tool-use-id>toolu_019HXHsgyC5rjzXWrRmbRsu6</tool-use-id>
> <output-file>/tmp/claude-1000/-home-adra-Documents-Projects-provision-fondos/a2e10d72-d896-4f6a-acda-96a7c94c872c/tasks/a9658d3c1871ad1f5.output</output-file>
> <status>completed</status>
> <summary>Agent "Explore web side for QA fixes" finished</summary>
> <note>A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once.</note>
> <result>I found all eight areas. The main gaps: there's no password show/hide toggle, the settlements list has no importe column at all, and the request edit form doesn't show the observations.
> 
> ## 1. Login and register
> - **Login** (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/login.ts`): has `email` and `password` fields (lines 19-30), built by `fieldRow` in `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/auth-form.ts:11`, where `type` can only be `'email' | 'password'` (line 6). The form sets `novalidate`.
> - **Login validation does not use Zod.** It uses a local `EMAIL_PATTERN` regex (line 14).
>   - Line 59 checks `email.trim()` against the regex. Line 63 only checks that the password is not empty.
>   - Line 67 sends the trimmed email and the password as typed, with no trimming.
>   - There are also Google and GitHub buttons (lines 70-82) and a link to `/registro`.
> - **Register** (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/register.ts`): has `email`, `password` and `confirm` fields (lines 12-29).
>   - `validate()` (lines 46-51) uses the same regex on the trimmed email. It also requires a password of at least 8 characters and checks that `confirm` matches.
>   - `signUp` gets the trimmed email (line 64). The password is not trimmed.
> - Messages are in `es.validation` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/i18n/es.ts:355-359`) and `es.authErrors`.
> - **No password show/hide toggle exists anywhere.** The only "toggle" match in the codebase is in `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/admin/budgets.ts:126`, which is unrelated.
> 
> ## 2. "Nueva solicitud" visibility
> All in `/home/adra/Documents/Projects/provision-fondos/apps/web/src/app.ts` unless noted:
> - **Router guard:** the `/solicitudes/nueva` route (lines 84-88) and `/solicitudes/:id/editar` (lines 89-93) use `guards.hasRole(Role.General)`. A failed check redirects to `/sin-acceso` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/router/guards.ts:44-50`).
> - **List view:** `/solicitudes` passes `canCreate: () =&gt; hasRole(Role.General)` (line 81). `hasRole` (line 64) reads `getMe()?.roles`. The button is drawn only when `!options.inbox &amp;&amp; options.canCreate()` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/requests/list.ts:37-45`), and its text is `es.requests.newButton` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/i18n/es.ts:149`).
> - **Nav:** there is no "Nueva solicitud" entry. `/home/adra/Documents/Projects/provision-fondos/apps/web/src/components/nav.ts:11-27` only lists `/solicitudes`, which all business roles can see.
> - **Home:** there is no link. `homeView` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/simple-views.ts:60-83`) only shows a welcome line, the department, the roles and `es.home.soon`.
> 
> ## 3. Request detail and edit form
> - **Detail view** (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/requests/detail.ts:24-35`) loads through `loadInto` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/components/async.ts:15-52`).
>   - **403 and 404 are not handled separately when loading.** Any failure shows the generic `es.common.loadError` with a retry button (async.ts lines 31-45).
>   - The status-specific messages in `actionErrorText` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/components/messages.ts:12-14`: 403 → `forbidden`, 404 → `notFound`) are only used for errors from actions, not for loading.
> - **Where observations are rendered:** built at `detail.ts:94-117` (author · date, text, and an optional `reply` shown as "Respuesta"). They are added under an `es.requests.observations` heading at lines 139-140.
>   - The observe form is at lines 146-189. It is hidden and appears when the Observar button is clicked (line 71).
> - **Edit form** (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/requests/form.ts`):
>   - When `current?.status === 3` (lines 105-106), it adds only a `reply` textarea. **It does not show the observation text.**
>   - The reply is included only if it's not blank (line 124).
>   - The input is validated with the shared `requestInputSchema` (line 116); any failure shows the generic `es.errors.invalid`.
> 
> ## 4. Settlements list
> - Columns (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/settlements/list.ts:13-40`): id (link), request (`#id · title`), requester, department, date, and status with an overdue badge.
> - **There is no importe column.** The list doesn't define one, and the data has no amount field for it either:
>   - `settlementSummarySchema` (`/home/adra/Documents/Projects/provision-fondos/packages/shared/src/settlement.ts:51-63`) has no amount field.
>   - The API's `toSummary` (`/home/adra/Documents/Projects/provision-fondos/apps/api/src/modules/settlements/settlements.service.ts:373-387`) doesn't return one.
> - Only the detail has amounts: `requestAmount` and `totals` (settlement.ts:152-157, service.ts:426-443).
> - Adding the column would mean changing the shared schema, the service's `toSummary` and the list. Zod would drop an extra field the API sends unless the schema declares it.
> 
> ## 5. Settlement detail
> All in `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/settlements/detail.ts` unless noted:
> - **Documents table** (`lineColumns`, lines 237-271): Nº, type, date (with an "outside window" badge), total, VAT, expense type, description, status (active/rejected).
>   - A budget column appears only if some line has a `budget`.
>   - Then a receipt column (view link, file input to attach or replace).
>   - An actions column (remove / reject) appears when lines can be edited, or for Control in state 6.
> - **Add-document form** (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/settlements/line-form.ts:43-135`): document type select, date, total amount, VAT (defaults to `'0'`), expense type select and description (max 500).
>   - VAT is locked for types without VAT, and the expense type is hidden for refunds (lines 84-92).
>   - It is checked with `settlementLineInputSchema`. The button is `es.settlements.line.add`.
>   - The form is only shown when `detail.canEditLines &amp;&amp; options` (detail.ts:211-213).
> - **Totals:** `totalsBlock` (lines 388-397) shows expenses, refunds, request amount and difference, plus a help line. It is placed right after the documents table (line 208). The request amount is also in the facts block (line 176).
> - **Submit button:** there is no dedicated one. It comes from `allowedActions`: the loop at lines 139-159 makes a button with `es.actions.submit` ("Enviar a aprobación", `/home/adra/Documents/Projects/provision-fondos/apps/web/src/i18n/es.ts:187`) and POSTs to `/settlements/:id/submit`. `authorize` goes through `buildAuthorizePanel` instead.
> 
> ## 6. Admin budgets
> In `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/admin/budgets.ts`:
> - **Year:** a number input `#period` (lines 17-21), defaulting to the current year.
> - **Department:** there is no selector. The API is called with only `GET /budgets?period=YYYY` (line 48), and the table lists every department, with department as a column (line 57).
> - **When data loads:** right away on mount (`show()`, line 91), then again when the `es.admin.load` button is clicked (lines 84-90). Changing the year does not reload by itself.
> - Columns (lines 57-75): department, breakdown, line, allocated and extension (editable inputs when `canEdit()`), used, available, period status, actions.
> 
> ## 7. Consultas
> In `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/reports/reports.ts`:
> - An optional from/to date filter with an Apply button that rejects an inverted range (lines 114-157).
> - It loads `/reports/dashboard`, `/reports/requests` and `/reports/settlements` together (lines 162-166).
> - Dashboard cards (lines 29-60): executed, in progress, observed, cancelled, rejected, reimbursements, deductions.
> - For requests and for settlements, `tables()` (lines 77-106) shows a header with total count · amount, then three tables, each with count and amount columns: by status (line 88), by department (`row.name`, line 94) and by budget line (`row.label`, line 100).
> - A footnote `settlementAmountHelp` (line 175) explains how settlement amounts are counted.
> 
> ## 8. Test patterns
> These are Vitest files placed next to the views, using `describe`/`it` and fakes from `/home/adra/Documents/Projects/provision-fondos/apps/web/src/test/fakes.ts`:
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/login.test.ts` (includes "signs in with the trimmed email and password")
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/register.test.ts`
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/requests/requests.test.ts`
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/settlements/settlements.test.ts` (list, inbox, detail, a nested "document form" block, closing panel)
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/reports/reports.test.ts`
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/admin/admin.test.ts` ("admin budgets" starts at line 137) and `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/admin/catalogs.test.ts`
> - Others: `/home/adra/Documents/Projects/provision-fondos/apps/web/src/app.test.ts`, `components/nav.test.ts`, `router/guards.test.ts`, `router/router.test.ts`, `api/client.test.ts` (all under `apps/web/src`)
> - End-to-end: `/home/adra/Documents/Projects/provision-fondos/e2e/smoke.spec.ts`</result>
> <usage><subagent_tokens>83228</subagent_tokens><tool_uses>10</tool_uses><duration_ms>64847</duration_ms></usage>
> </task-notification>

### 2026-12-08T18:17:26.694Z

> <task-notification>
> <task-id>a55bcfee9b616f0ca</task-id>
> <tool-use-id>toolu_016b7cHhc3RDdXgYkc5RE1Ts</tool-use-id>
> <output-file>/tmp/claude-1000/-home-adra-Documents-Projects-provision-fondos/a2e10d72-d896-4f6a-acda-96a7c94c872c/tasks/a55bcfee9b616f0ca.output</output-file>
> <status>completed</status>
> <summary>Agent "Explore API side for QA fixes" finished</summary>
> <note>A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once.</note>
> <result>Findings for all 8 questions. All paths are under `/home/adra/Documents/Projects/provision-fondos`.
> 
> ## 1. Roles and who may create a request
> - **Role resolution:** `RolesService.resolve` in `apps/api/src/auth/roles.service.ts:26-39`. It is called from `auth/auth.service.ts:48`, and the managed department comes from `auth/people.repository.ts:87`.
>   - An inactive person gets no roles (`:27`).
>   - `isAdmin` adds Admin (`:29`).
>   - A person who manages a department gets AreaManager. Managing CONTROL DE GESTION also adds Control, and managing TESORERIA also adds Treasury (`:30-33`).
>   - Otherwise, a person with a department gets General (`:34-36`). If nothing applied, the role is Pending (`:37`).
> - **Does an admin also get General? Yes, as long as the admin has a department and does not manage it.** `es_admin` does not decide this; the department check is separate. The seeded admin Adela is in CONTROL DE GESTION and does not manage it (`prisma/seed-core.ts:52-60`, managers at `:64-68`), so she gets `[ADMIN, GENERAL]`. An admin with no department gets only `[ADMIN]`.
> - **Create:** `POST /requests` requires `@Roles(Role.General)` (`modules/requests/requests.controller.ts:57-65`). `RequestsService.create` (`requests.service.ts:224-247`) checks, in order:
>   - no department → 403 (`:225`)
>   - the department has no manager → 422 (`:227-229`)
>   - `assertRules` → 422 if `spendDays` is above `max_dias_gasto`, or the budget line is not in the department's budget for the current period (`:381-396`)
>   - then it creates the request in Editing and writes a history row.
> - Admin gets no special handling in create. Only the General role counts.
> 
> ## 2. Is the read scope applied to GET /:id? Yes, and an out-of-scope user gets 404, not 403
> - **Requests:** `requests.controller.ts:67-75` (any business role) → `RequestsService.get` (`requests.service.ts:195-199`) → `repository.findVisible(id, readScopeFor(user))` → 404 `'Request not found'`. The repository's `findVisible` (`requests.repository.ts:122-127`) runs `findFirst` with `AND: [{id}, requestScopeWhere(scope.requests)]`, built at `:20`.
> - **Settlements:** `settlements.controller.ts:65-73` → `SettlementsService.get` (`settlements.service.ts:79-83`) → `findVisible` (`settlements.repository.ts:232-237`, using `settlementScopeWhere` from `:28`) → 404.
> - **Transitions:** these use `tx.lock(id, scope)` with a `visible` flag. The order of checks is 404 (not visible) → 403 (wrong actor) → 409 (wrong state) → 422 (business rule). See `requests.service.ts:361-373` and `settlements.service.ts:297-305`.
> - **Exception:** `afterAction` (`settlements.service.ts:184-188`) re-reads the settlement with no scope filter after the user's own action. This is intentional.
> - **Policy definition:** `auth/read-scope.policy.ts:30-76`.
>   - Admin sees everything.
>   - General sees what they requested.
>   - AreaManager sees their department; for settlements, Editing (0) is excluded.
>   - Control sees requests in 1/5/2, settlements in 1/6/2, and settlements in 3/4 when `origin=CONTROL`.
>   - Treasury sees requests in 5/2.
> 
> ## 3. Settlement submit and authorize
> - **Status codes:** `packages/shared/src/enums/index.ts:14-22`. Editing=0, Approved=1, Authorized=2, Observed=3, Rejected=4, PendingApproval=5, SentToControl=6.
> - **Submit:** goes from `{Editing}` or `{Observed, origin AREA}` to PendingApproval (`settlement-transitions.ts:36-37`). In `perform` (`settlements.service.ts:111-144`) the checks are:
>   1. lock and scope → 404
>   2. `resolveTransition` → 403 or 409
>   3. `applyRules`: submit needs at least one active line, otherwise 422 (`:327-329`)
> 
>   Nothing else is checked on submit: no difference or limit check, no receipt-required check, no deadline check. `overdue` is informational only (`:391-395`).
> - **Difference:** `computeFigures` in `settlement-totals.ts:242-254` computes `difference = expenses + refunds - requestAmount`, counting only active lines.
> - **Adjustment strategies:** `closing/adjustment.ts:28-68` has `BalancedStrategy`, `PayrollDeductionStrategy` (negative difference) and `ReimbursementStrategy` (positive difference). `selectAdjustment` returns null when `|diff| &gt; limit` (the limit is inclusive).
> - **`limite_diferencia`:** key at `enums/index.ts:60`, default `'100'` at `:71`.
> - **Authorize:** `settlements.service.ts:153-177` → `closeSettlement` (`closing/authorize.ts:101-175`). Steps:
>   1. requester has no department → 422
>   2. difference outside the limit → 422 with details (`:121-128`)
>   3. resolve budget-line assignments (default is the request's own line) and validate them (`:178-201`)
>   4. per line, sorted: lock the row, check `allocated + extension - used &gt;= charge` (422 otherwise), then `addUsed`
>   5. `assignLine`, then the accounting entries, then the adjustment
> 
>   The status then becomes Authorized (2).
> - **Detail view:** shows the same limit through `closingView` (`settlements.service.ts:429-446`, `:473-480`).
> - **There is no class called `SettlementClosingCalculator`.** The logic is the `computeFigures`, `selectAdjustment` and `closeSettlement` functions above.
> 
> ## 4. Document line: is there a document-number field? No
> - **Prisma `SettlementLine`** (`apps/api/prisma/schema.prisma:197-220`) has these fields: `settlementId`, `lineNumber`, `documentTypeId`, `documentDate`, `totalAmount`, `vatAmount`, `period?`, `departmentId?`, `breakdownId?`, `budgetLineId?`, `status`, `expenseTypeId?`, `description?`, `receiptPath?`. There is no `num_documento` or `documentNumber`.
> - The only `documentNumber` in the project is the person's ID number (`seed-core.ts:10`).
> - **Add-line Zod schema:** `packages/shared/src/settlement.ts:15-23`:
> ```ts
> documentTypeId: z.number().int().positive(),
> documentDate: dateString,
> totalAmount: moneyStringSchema,
> vatAmount: vatStringSchema.default('0'),
> expenseTypeId: z.number().int().positive().nullish(),
> description: z.string().trim().max(500).nullish(),
> ```
> - **Related code:** the line view schema is at `settlement.ts:68+`, `buildLine` is at `settlements.service.ts:335-363`, and `toLineView` is at `:497-523`.
> 
> ## 5. Settlement list fields: the request amount is not included
> - `settlementSummarySchema` (`packages/shared/src/settlement.ts:51-63`) and `toSummary` (`settlements.service.ts:373-388`) return: `id`, `requestId`, `requestTitle`, `status`, `observationOrigin`, `requester{id,name}`, `department{id,name}|null`, `date`, `overdue`, `allowedActions`.
> - `requestAmount` only appears in the detail response (`settlement.ts:151-152`, `settlements.service.ts:434`).
> - The repository already loads `row.request.amount` for the list, so adding it would not need a new query.
> 
> ## 6. Reports
> Code is in `apps/api/src/modules/reports/reports.service.ts`. Every query is limited by `readScopeFor(user)`. The filter is only `from`/`to` (`packages/shared/src/reports.ts:6-10`).
> 
> **`/reports/requests`** (`:61-114`):
> - It does not filter by status, so **Rejected (4) and Cancelled (6) are counted** in the total, by department and by line.
> - Amounts are the request amounts.
> - Departments are grouped by the requester's department name ("Sin departamento" when there is none). Lines are grouped by the line chosen in the request.
> - The date filter is on `requestDate` (`reports.repository.ts:311-316`).
> 
> **`/reports/settlements`** (`:120-173`):
> - It also does not filter by status, so **Rejected (4) is counted** in the total, by status and by department.
> - The amount is the active expenses only (`expensesOf`, `:41-50`; refunds excluded).
> - By line, only Authorized settlements count, using the line each document was assigned (`:147`, `:241-263`).
> - Reimbursements and deductions come from `row.adjustment`.
> - The date filter is on the settlement `date` (`reports.repository.ts:318-336`).
> 
> **`/reports/dashboard`** (`:180-239`):
> - Executed = Authorized settlements, amount = their expenses.
> - In-progress requests = statuses 0/1/5, plus Delivered (2) requests whose open settlement is not Authorized. Open settlements are found with `openSettlementStatuses`, which excludes 4 and ignores scope (`reports.repository.ts:343-349`).
> - In-progress settlements = statuses 0/1/5/6.
> - Rejected requests (4) and settlements (4) are only counted as separate numbers. Their amounts are not added anywhere.
> 
> ## 7. Budgets admin endpoint
> - The route is `GET /budgets`, with no `/admin` prefix: the controller is `@Controller()` (`modules/admin/admin.controller.ts:37`, `:89-96`). The class comment says every route is Admin-only, but this route also allows Control (`@Roles(Admin, Control)`).
> - **The only query param is `period`, the year.** It defaults to the current period, and a non-integer value also falls back to it.
> - **There is no department param.** `listBudgets(period)` (`admin.service.ts:148-163`) → `budgetRows` (`admin.repository.ts:72-78`) filters only by `{ period }` and sorts by department, breakdown, line.
> 
> ## 8. Seed
> - **Entry point:** `apps/api/prisma/seed.ts`. It loads the root `.env` (or `ENV_FILE`) (`:9`), runs `seedDatabase`, then `linkAuthUsers`.
> - **Data:** `seed-core.ts` only uses upserts or find-then-update; it deletes nothing.
> - **People** (`seed-core.ts:15-61`), all `@fondos.test`:
> 
> | Email | Name | Department | Manager? | Admin? |
> |---|---|---|---|---|
> | tesoreria | Teresa Pagos Lopez | TESORERIA | yes | no |
> | control | Carlos Gestion Ruiz | CONTROL DE GESTION | yes | no |
> | comercial | Carmen Ventas Diaz | COMERCIAL | yes | no |
> | usuario | Ulises Comercial Perez | COMERCIAL | no | no |
> | admin | Adela Sistema Mora | CONTROL DE GESTION | no | yes |
> 
>   Managers are set at `:64-68`.
> - **Password:** read from `process.env.SEED_PASSWORD` (`seed.ts:33`). If Supabase credentials are set but the password is missing, the seed throws (`:38`). `.env.example:10` has `SEED_PASSWORD=` empty. The literal `Seed-local-1234` is no longer in the code; it only appears in `docs/prompts/registro.md:377` as the old default.
> - **Supabase auth users:** `linkAuthUsers` (`seed.ts:30-46`) is skipped when `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is missing, or the URL contains `&lt;project&gt;`.
>   - `ensureAuthUser` (`seed-auth.ts:17-31`) calls `POST {url}/auth/v1/admin/users` with `email_confirm: true`, using the secret key as both `apikey` and Bearer.
>   - On a 422 (user already exists) it pages through `GET /auth/v1/admin/users` to find the id (`:33-49`). It never updates the password of an existing user.
>   - It then sets `person.authUserId` for the active person with that email.
> - **Reset scripts: none exist.** The root `package.json` has `db:generate`, `db:migrate` and `db:seed`. `apps/api/package.json:12-14` has `db:migrate` (`prisma migrate deploy`), `db:generate`, and `db:seed` (`bun prisma/seed.ts`). No package.json has a reset script.</result>
> <usage><subagent_tokens>75272</subagent_tokens><tool_uses>13</tool_uses><duration_ms>79798</duration_ms></usage>
> </task-notification>
