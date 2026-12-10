# Registro de prompts y decisiones

## Planificación (4 y 5 de diciembre, asistente Claude)

- Definición de requisitos mediante preguntas y respuestas.
- Decisiones: Bun, Vite, Zod, Biome, Prisma, Playwright, Vercel/Render/Supabase.
- Negocio: sin reserva de presupuesto; solo el responsable de área rechaza solicitudes; los responsables no crean solicitudes; Supabase Auth guarda las contraseñas.

### Prompts de la conversación

Copiados sin cambios de la [conversación compartida](https://claude.ai/share/0a91de30-c1da-47b3-94ee-709be388b966).

#### 1. Pedir un plan y preguntas antes

> I want to create a complete development plan for this system so I can use it to start building in Claude Code.
> Here is my proposed tech stack and requirements:
>
>     Frontend: Vanilla TypeScript and Tailwind CSS
>     Backend: Node.js with NestJS (please confirm if NestJS integrates smoothly with the Supabase JS client/libraries; if not, I am open to using Express)
>     Database & Backend Hosting: PostgreSQL via Supabase
>     Frontend Hosting: I am considering Cloudflare Pages, but please suggest other strong alternatives
>     Testing: Vitest (unit/integration) and Cypress (end-to-end)
>     Authentication & Optional Features: Implement OAuth for option #1, and keep the remaining two points as optional features for now, if its possible to implement any of the optional feature quickly and easily let me know.
>
> Before generating the plan, please ask me detailed, targeted questions to clarify all functional and technical requirements so we can define the complete architecture.

#### 2. Fijar el plazo y el equipo

> A
> 1. december 11 is firm, the development is principally for 1 person but could receive help, the hours are the necessary for deployment
>
>     Default

#### 3. Decidir el stack

> Section A: Timeline & Language
>
>     Q1 (Timeline & Team): December 11 is a firm deadline. Development is primarily solo (1 person), though I may receive occasional help, and I will dedicate whatever hours are necessary to deploy on time.
>     Q2: Use default.
>     Q3 (Language): All documentation and the UI must be in Spanish; the codebase (variables, comments, commits) must be in English.
>
> Section D: Authentication
>
>     Q17 (OAuth Providers): Use Google and GitHub as the OAuth providers.
>     Q18: Use default.
>
> Section E: Architecture, Hosting & Tooling
>
>     Q19 (first item in E): Use default.
>     Q20 (ORM / Data Access): Use Prisma for database access.
>     Q21 (Budget & Hosting): Yes, strictly free-tier tools only. Use Vercel, Render and Supabase for deployment.
>     Q22: Use default.
>     Q23: Use default.
>     Q24 (AI Coding Tools): Primarily Claude Code, with GitHub Copilot as a fallback.
>
> Section F: Remaining Requirements
>
>     Use default for all questions in this section."
>
> Add the usage of bun as package manager and runtime for deployment, biome for linting and formatting, suggest if more tools could be suitable.
> Im preparing an updated document for parts B and C

#### 4. Calidad, contenedores y skills

> Yes, use vite and zod, is important for the project, GH actions also, swagger for the documentation of the api. if containers are needed use podman, if not keep it like that. If biome config could be complicated or cause errors consider eslint and prettier, or vite environment using oxlint. Good programming practices are important, also dessign patterns and clean code. While i complete the bussiness info suggest me skills for the agenst config for claude

#### 5. Playwright y documentación

> change cypress for playwright for e2e, also keep in mind that documenting everything is important, even the prompts and process, so consider the use of jsdocs also. With these new structure of the db let me know if there are still necessary info to be know, if yes ask me

#### 6. Segunda versión del proceso

> This is an improved and more detailed process, ask me if there are remaining questions

#### 7. Pedir las preguntas en español

> Make the questions in spanish and detailed to understand and answer better
> in the defaults apply all except the second. clave persona is referred to the password, the id persona you mention is the identifier, use id usuario for this purpose

#### 8. Decidir las reglas de negocio

> In 1 the first table is correct just change state 4, only the responsable de area assign and it goes only from 0 or 3.
> In 2 apply option B
> In 3, 4, 5, 6 and 8 apply the proposal
> In 7 responsable solo aprueba para los subordinados, no puede hacer solicitudes

#### 9. Pasar el plan a Claude Code

> I want the implementation plan to be made by claude code with opus plan, what files should i bring to there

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
> * **Actualización de contraseña por defecto:** Modificar la contraseña predeterminada generada en el *seed* para los usuarios iniciales, reemplazando la actual (`[contraseña anterior omitida]`) por una nueva credencial definida en la configuración.
> </pasted_content id="42de">
> 
>  take in account this bugs and changes and make a plan to fix them

## Correcciones de QA (8 de diciembre)

- **Objetivo:** corregir los 14 puntos de la revisión de QA (permisos, acceso, solicitudes, liquidaciones, presupuestos, consultas y entorno).
- **Prompt clave:** el texto de requerimientos de QA de arriba, con la petición de hacer primero un plan.
- **Generado:** rama `fix/qa-feedback` con el rol del administrador, validación de credenciales y botón de mostrar contraseña, observación visible al editar, número de documento, importe exacto al enviar, importe en el listado, filtro de presupuestos, consultas sin rechazados, semilla actualizada y `db:reset-data`. Decisión 0017.
- **Sobre el acceso por ID:** la API ya filtraba por ámbito. Se añadieron pruebas con un segundo Usuario General y una pantalla clara de "sin acceso".
- **Corregido durante la revisión:** el plan dejaba el número de documento opcional; se pidió obligatorio y rellenar las filas de prueba.
- **Incidente:** `bun run db:migrate` se ejecutó contra la base de datos remota de Supabase del `.env`, creyendo que era la local, y aplicó la migración `document_number`. No se borraron datos. Antes de usar estos scripts hay que comprobar `DATABASE_URL`.

### 2026-12-09T00:03:48.908Z

> push it, open the PR and merge

### 2026-12-10T10:39:15.597Z

> Start the 6th phase, ask me if you need something or a previous config

### 2026-12-10T10:43:05.464Z

> Continue with the 6th phase

## Fase 6: E2E, documentación y ensayo (10 de diciembre)

- **Objetivo:** cubrir los flujos clave con pruebas E2E, documentar y preparar la exposición, sin funciones nuevas.
- **Prompt clave:** "Start the 6th phase, ask me if you need something or a previous config". El asistente preguntó cómo ejecutar las E2E con `.env.test` vacío; se eligió un sustituto local de Supabase (decisión 0018).
- **Generado:** 19 pruebas Playwright (registro, ciclo completo, observaciones, rechazos, anulación, descuento y reembolso, acceso denegado, administración), job de CI con PostgreSQL, README, `docs/permisos.md`, `docs/demo.md` y TypeDoc (`bun run docs`).
- **Corregido durante la fase:** las E2E encontraron que tras "Devolver al solicitante" o "Revertir a edición" la pantalla mostraba "sin acceso" aunque la acción había funcionado; ahora vuelve al listado. Algunas pruebas tenían localizadores o expectativas erróneas (dos elementos `status`; 404 y no 409 para lo que está fuera de ámbito).
- **Revisión de seguridad:** secretos, `innerHTML`, RLS, CORS y acceso sin token; resultado en `docs/permisos.md`.

### 2026-12-10T11:14:16.986Z

> In this phase i also want to create a simple repo with a astro web page for the explanation of the code parts to be reviewed, the a summary of the unitary tests showing the most important parts of it and also the same for the e2e tests, i think is convinient to create another repo for that and make the deploy in gh pages but give me your feedback and ask me everything you consider necessary, first make the plan and then i tell you which 3 parts of the code are going to be reviewed, i also accept suggestions

### 2026-12-10T12:21:15.570Z

> Now set aside the docs part, now that the functionality is done i want a major rework of the fronted because is to simple, i want to add icons where is possible for example in the oauth buttons or buttons like mostrar in the login or bandeja, also i want to have animations when possible to avoid the feel of slowness when the backend is responding and the front charging. i want the inicio page to be more detailed and merge it with control. Look for js libraries, technologies or skills that could be use for this purpose and give me suggestions and ask questions wherever is possible

### 2026-12-10T18:43:35.446Z

> Theres a visual bug, the sidebar appears on the login when it is not needed. in historial of solicitudes or liquidaciones i want to improve the ui to highlight the current stage of the process, when the login is not correct there is not feedback. In observaciones part i want that it follows the same styles and round corners than the other element on screen. if possible improve a bit the main administracion part because is a bit simple, the admnistracion part in inicio is good keep that. Also improve the catalogos view one because for adding a gasto the content is not the best, same for departamentos

### 2026-12-10T18:44:30.901Z

> Theres a visual bug, the sidebar appears on the login when it is not needed. in historial of solicitudes or liquidaciones i want to improve the ui to highlight the current stage of the process, when the login is not correct there is not feedback. In observaciones part i want that it follows the same styles and round corners than the other element on screen. if possible improve a bit the main administracion part because is a bit simple, the admnistracion part in inicio is good keep that. Also improve the catalogos view one because for adding a gasto the content is not the best, same for departamentos. I want to only run the e2e ci for pushes to main, for other branches only normal tests

### 2026-12-10T18:53:43.255Z

> sorry i want e2e to run on prs to main, not only on pushes

### 2026-12-10T18:54:38.052Z

> fix the inputs in the screens to use the round corners

### 2026-12-10T19:01:06.055Z

> ok then if everything is correct merge the pr to main

### 2026-12-10T19:16:59.976Z

> 
> 
> <pasted_content id="3da7">
> 
> e2e
> Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@v4. For more information see: https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/
> </pasted_content id="3da7">
> 
>  fix this warning open a new branch for general refactoring but dont open the pr until ready

### 2026-12-10T19:21:12.357Z

> Change the references from pagaduria across the project to tesoreria, also in the ui tesoreria has no participation in liquidaciones process but still have the option to it delete the option for this user

### 2026-12-10T19:49:09.618Z

> Change pendiente de ti text for Pendientes, i want each deparment to have different colors in the Bienvenido part, also as the system no longer includes this delete reembolsos and descuentos from the dashboard. In the dashboard only show graficos title if there are data to show if not show a placeholder or dont show Graficos. if possible improve desde and hasta inputs in consultas

### 2026-12-10T20:03:51.862Z

> The reingreso option in usuario for admin allow to register many times the same user and also dont let remove a user that is registered

### 2026-12-10T20:13:12.726Z

> So lets remove reingreso because if activo is not selected and i made a reingreso the user duplicates again, i think that only manage activo and inactivo is a good option but suggests other solution if there is a better one also i want a screen to manage users passwords to change them when needed

### 2026-12-10T20:30:36.541Z

> Yes better implement forgot my password to avoid admin to sign in as other users

### 2026-12-10T20:43:28.738Z

> Fix the mostrar button because it changes the width when its pressed and alter the contraseña wide in login then make the necessary commits and merge

### 2026-12-10T20:54:19.502Z

> delete all the merged branch except the refactor general

### 2026-12-10T21:02:11.142Z

> Now finaly inside the refactor branch i want a complete refactor of the project, look for legacy or dead code, try to reuse components where possible and follow good programming practices, clean code and design patterns when needed, try to reduce code wherever is possible without altering the current functionality, after check the project keeps the same functions review the tests delete the ones that are duplicates or that are not verifying things or works incorrectly. Then look for the deployment files and look if its possible to optimize something of this. To make any important decission ask the necessary questions for aproval

### 2026-12-10T21:07:10.080Z

> <task-notification>
> <task-id>afd0058950eb80c7c</task-id>
> <tool-use-id>toolu_01E4W7o3cbEX1v24VxqW2Bko</tool-use-id>
> <output-file>/tmp/claude-1000/-home-adra-Documents-Projects-provision-fondos/97331d4b-7fc1-4882-9d06-4acb33d5676d/tasks/afd0058950eb80c7c.output</output-file>
> <status>completed</status>
> <summary>Agent "Audit web app code" finished</summary>
> <note>A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once.</note>
> <result># Audit of `apps/web` for the planned behaviour-preserving refactor
> 
> There are 5,690 production lines (excluding tests and `src/test/`) and roughly 2,650 test lines. All paths below are relative to `/home/adra/Documents/Projects/provision-fondos/apps/web/`, except the e2e files in `/home/adra/Documents/Projects/provision-fondos/e2e/`.
> 
> The two biggest wins:
> - **One shared action helper.** About 20 places repeat the same busy/error/toast/reload code. Replacing them saves around 100 lines.
> - **Shared detail-page components.** The request and settlement detail views carry about 110 duplicated lines.
> 
> I estimate the whole plan saves about 500 lines (around 9%). The main risk is the DOM structure that the e2e helpers `fact()` and `getByRole('listitem')` rely on (section 0).
> 
> ---
> 
> ## 0. What the tests depend on (do not break)
> 
> **e2e (`e2e/support.ts` and the specs)**
> - **`fact(page, label)`** (`support.ts:64-69`) looks for `dl div` containing a `dt` whose text matches the label exactly, then reads its `dd`. It is used on:
>   - the facts list in both detail views;
>   - the authorize panel (`fact(control,'Cierre de la liquidación')`, `adjustments.spec.ts:48`, built by `authorize-panel.ts:112`).
>   
>   Any shared fact-row component must keep `dl &gt; div &gt; dt + dd`, and each label must be the whole text of its `dt`.
> - **`auth.spec.ts:35`** expects `page.getByRole('listitem')` to equal exactly `['Usuario General']` on the home page. Only the role chips in `home.ts:103-109` may be `&lt;li&gt;` on that page for a General user. Do not turn the sidebar nav or the pending block into lists.
> - **`getByRole('alert')`** (`auth.spec.ts:18,40`, `smoke.spec.ts:35`) uses strict mode with an exact text match. Each auth screen must keep exactly one `role="alert"` element.
> - **`getByRole('status')`** (`auth.spec.ts:15`, `recover-password.spec.ts:17`) relies on the single `info` paragraph in `register.ts:31` and `recover.ts:19`.
> - **Accessible names the e2e tests use** (keep them exactly):
>   - Labels: `'Correo electrónico'`, `'Contraseña'` (exact), `'Contraseña (mínimo 8 caracteres)'`, `'Repite la contraseña'`, `Departamento ${email}`, `'Límite de la diferencia (€)'`, `'Título'`, `'Descripción'`, `'Importe'` (exact), `'Partida presupuestaria'`, `'Fecha en que se necesitan los fondos'`, `'Días para gastar'`, `'Tipo de documento'`, `'N.º de documento'`, `'Fecha del documento'`, `'Importe total'`, `'IVA'`, `'Tipo de gasto'`, `'Adjuntar justificante 1'`, `'Observación (obligatoria)'`, `'Respuesta a la observación'`, `'Nueva contraseña (mínimo 8 caracteres)'`.
>   - Buttons: matched with `exact: true` (`support.ts:72`).
>   - `tableRow(...).getByRole('button', {name:'Guardar'})` needs the save button to stay inside the same `&lt;tr&gt;` (users, parameters).
> 
> **Unit tests (`src/**/*.test.ts`)**
> - **A single alert per screen.** Many tests use `getByRole(container,'alert').textContent` with `toBe(exact)` (login, register, recover, requests, settlements, admin, parameters, reports). Adding a second `errorBox()` to any of those screens breaks them. Only catalogs uses `getAllByRole('alert')[0]`, so the page-level box must stay first in DOM order (`catalogs.test.ts:125`).
> - **Error text.** `textContent` must equal the message exactly. Switching from `textContent=` to `showError()` is safe, because the svg adds no text.
> - **Expense row visibility** (`settlements.test.ts:350-356`): the test reads `getByLabelText(es.settlements.line.expenseType).parentElement` and checks its `hidden` class. A shared field builder must return the wrapper `div` as the input's direct parent, and the `hidden` toggle must stay on that wrapper.
> - **Budget label** (`admin.test.ts`): `getByLabelText('extension COMERCIAL Transporte')` depends on the English accessible name built at `budgets.ts:142`. That name is an accessibility bug (see 3.4), so fixing it requires updating this test.
> - **Ordering-dependent tests:**
>   - `getAllByRole('button',{name: es.common.save})[1]` or `[last]` in `catalogs.test.ts` needs document types to render before expense types.
>   - `getAllByRole(... es.catalogs.add)[0|1]` follows the same order.
> - **No buttons in some states:**
>   - `requests.test.ts:111`: no `&lt;button&gt;` at all on a final request, so an action bar must render nothing when there are no actions.
>   - `settlements.test.ts:369`: no button in the not-accessible state.
> - **Other structural assertions:**
>   - `querySelectorAll('tbody tr')` (`settlements.test.ts:135,147`)
>   - `select[id^=assign-]` (`settlements.test.ts:437`)
>   - `table input` count of 0 (`admin.test.ts:191`)
>   - `.spinner` inside the button (`feedback.test.ts:18`)
>   - `aria-current="step"` (`progress.test.ts:37`)
>   - `canvas[aria-hidden]` (`home.test.ts:74`)
>   - `#toasts` (`admin.test.ts:53`)
>   - `getByText(es.settlements.closing.result.REIMBURSEMENT)` (single match)
> - **Inbox** (`settlements.test.ts:71`): the inbox must not contain the text "Liquidaciones" when settlements are off.
> 
> ---
> 
> ## 1. Dead or legacy code
> 
> | # | Item | Evidence | Risk to remove |
> |---|---|---|---|
> | 1.1 | **i18n keys nothing references** (checked against src, tests and e2e, after expanding aliases such as `t = es.settlements.line`, `c`, `r`, `h`) | `app.subtitle` (`es.ts:5`), `common.cancel` (62), `common.detail` (66), `settlements.inboxTitle` (108), `requests.settlement` (229), `admin.hasAccess` (314), `admin.members` (318), `catalogs.deactivate` (383), `catalogs.activate` (384) | Very low |
> | 1.2 | **Keys that look unused but are reached dynamically (keep them)** | `es.actions[action]`, `es.toast[action]` (`toast.edit` is reachable: settlement `edit` is a POST, `apps/api/.../settlements.controller.ts:135`), `es.confirm.request[action]` (`requests/detail.ts:52`), ``es.settlements[`origin${…}`]`` (`settlements/detail.ts:128`), `es.requestStatus` and `es.settlementStatus` (`format.ts:24,29`), `es.roles[role]`, `es.authErrors[...]`, `es.validation[...]` (`passwordLong` is emitted by the shared schema, `packages/shared/src/auth.ts:35`), `es.parameters.labels[key]`, `es.sessionError[code]`, `t.result[...]` | n/a |
> | 1.3 | **Unused icons** in `components/icons.ts` | `info` (57), `external` (61), `upload` (76), `userCheck` (77) and their lucide imports (`Info`, `ExternalLink`, `Upload`, `UserCheck`) | Very low (tree-shaking already drops most of the cost) |
> | 1.4 | **Dead CSS** | `styles.css:63` `summary` cursor rule; there is no `&lt;details&gt;`/`&lt;summary&gt;` anywhere in src | Very low |
> | 1.5 | **Attribute written but never read** | `users.ts:78` `select.dataset.userId`. Also `budgets.ts:146` `data-field`, which exists only so the save handler can query it (see 3.2) | Low |
> | 1.6 | **Exports with no outside consumer** | `createSupabaseAuth` (`auth/auth.ts:46`, only used inside the file); `Store.update` (`store/store.ts:5,20`, only used in `store.test.ts:10`) | Low (test update needed for `update`) |
> | 1.7 | **Mode used only by tests** | `requestListView({inbox:true})` (`requests/list.ts:35,49,58`): production always passes `inbox:false` (`app.ts:88`), and `/bandeja` uses `inboxView`. The only caller is `requests.test.ts:45` | Low–medium (remove the option and that test) |
> | 1.8 | **Branch that is effectively dead** | `adminBudgetsView(api, canEdit)` gets `() =&gt; hasRole(Role.Admin)` (`app.ts:151`), but the route is guarded by Admin. `canEdit()` is therefore always true in production, and the read-only branch (`budgets.ts:136`, `108-115`) only runs in `admin.test.ts:191` | Medium (the guard could later allow other roles; keep, or document as intentional) |
> | 1.9 | **Dependencies** | All runtime dependencies are used: `lucide` (`icons.ts`), `motion` (lazy, `motion-lib.ts`), `chart.js` (lazy, `draw-bars.ts`), `zod` (type-only in `api/client.ts:2`, plus a test), `@supabase/supabase-js`. All dev dependencies are used (`@testing-library/dom` in 10 test files). Not dead, but all dev dependencies are pinned to `latest` (`package.json`), which makes builds unreproducible | n/a |
> | 1.10 | **Unused or misplaced files** | No unused files. `views/auth-form.ts` is legacy-placed: its `errorBox` and `showError` are imported by 14 non-auth files through `'../auth-form'` | n/a |
> | 1.11 | **Duplicate i18n values** (merge optional; tests reference both key paths) | `requests.observationText` = `settlements.observationText`, `sendObservation`, `observations`, `noObservations`, `history`, `maxSpend`, `maxSettlement`, `requester`, `department`, `status`, `id`; `toast.saved` ('Cambios guardados') vs `admin.saved` ('Cambios guardados.', which differs only by a period) | Medium (test edits; accessible names unchanged) |
> 
> ---
> 
> ## 2. Duplication, with proposed shared components
> 
> ### 2.1 Workflow detail: `views/requests/detail.ts` vs `views/settlements/detail.ts` (highest value)
> 
> | Duplicated block | Request | Settlement |
> |---|---|---|
> | `row()` fact row (identical) | 20-24 | 34-38 (plus a variant at `authorize-panel.ts:20-24` with dt `w-56 font-medium` and no responsive layout) |
> | Facts `dl` card | 107-119 | 125-143, totals 367-376, closing panel `authorize-panel.ts:106-116` |
> | `run()` action runner (lock buttons, busy, clear message, post, toast, reload; restore on failure) | 48-70 | 76-98 |
> | Action bar loop (observe toggle button, danger vs primary, icon prepend) | 72-105 | 99-123 |
> | `buildObserveForm` (character-for-character identical apart from the URL and i18n paths) | 135-186 | 378-429 |
> | Section headings `h2 text-lg font-medium` | 128, 130 | 178, 191, 193 |
> 
> **Proposed `src/components/facts.ts`**
> ```ts
> export type Fact = readonly [label: string, value: string | Node];
> /** div &gt; dt + dd, the structure e2e `fact()` reads. */
> export function factRow(label: string, value: string | Node, variant?: 'default' | 'strong'): HTMLElement;
> export function factList(facts: (Fact | false | null | undefined)[],
>   opts?: { title?: string; help?: string; card?: boolean; variant?: 'default' | 'strong' }): HTMLDListElement;
> ```
> This replaces both `row`s, `totalsBlock` (`settlements/detail.ts:367-376`), the request facts, and the authorize panel's `row` and `dl`. Conditional facts become `cond &amp;&amp; [label, value]`, replacing the `...(x ? [row()] : [])` spreads at `settlements/detail.ts:127-129`. Saves about 30 lines.
> 
> **Proposed `src/components/workflow.ts`**
> ```ts
> export function workflowActions&lt;A extends string&gt;(o: {
>   api: ApiClient; base: string;                  // '/requests/7'
>   schema: ZodType&lt;unknown&gt;;
>   actions: readonly A[];
>   error: HTMLElement;
>   confirm?: Partial&lt;Record&lt;A, string&gt;&gt;;          // es.confirm.request | es.confirm.settlement
>   danger(a: A): boolean;                         // reject|cancel
>   custom?: Partial&lt;Record&lt;A, (() =&gt; HTMLElement) | null&gt;&gt;; // edit link, observe toggle, null = skip ('authorize')
>   blocked?(a: A): boolean;                       // submit &amp;&amp; OUT_OF_LIMIT
>   after(a: A): void;                             // reload, or navigate for return/revert
> }): HTMLElement;
> 
> export function observeForm(o: {
>   api: ApiClient; path: string; schema: ZodType&lt;unknown&gt;;
>   error: HTMLElement; onSent(): void;
> }): { form: HTMLFormElement; toggle: HTMLButtonElement };
> ```
> Saves about 80 lines across both files.
> 
> **Behaviour notes to preserve:**
> - The settlement's `blocked` button is kept out of `buttons`, so it stays disabled after a failure (`settlements/detail.ts:119-121`).
> - `return` and `revert` navigate to `/liquidaciones` instead of reloading (`85-86`).
> - Request `edit` is an `&lt;a&gt;` (`requests/detail.ts:73-83`, tested by `getByRole('link',{name: es.actions.edit})`), while settlement `edit` is a POST button.
> - Passing all of `es.confirm.settlement` is safe: `authorize` is skipped, and `removeLine`/`rejectLine` are not actions.
> 
> ### 2.2 One action runner for every mutation (highest value overall)
> 
> The `.then(() =&gt; { toast; reload }, (f) =&gt; { error = actionErrorText(f); setBusy(false) })` pattern appears in:
> - `requests/detail.ts:59-69,174-183`
> - `requests/form.ts:147-156`
> - `settlements/detail.ts:87-97,280-282,322-325,345-348,357-360,417-426`
> - `line-form.ts:127-136`
> - `authorize-panel.ts:90-101`
> - `users.ts:127-142`
> - `departments.ts:52-62,131-137`
> - `budgets.ts:166-181,184-197`
> - `catalogs.ts:156-168,195-201,241-255,292-298`
> - `parameters.ts:55-63`
> 
> That is about 21 call sites at 6-12 lines each.
> 
> **Proposed `src/components/action.ts`**
> ```ts
> export function runAction&lt;T&gt;(o: {
>   call: () =&gt; Promise&lt;T&gt;;
>   error: HTMLElement;
>   busy?: HTMLButtonElement;      // spinner + disabled
>   lock?: HTMLButtonElement[];    // group disabled while running
>   success?: string;              // toast text
>   then?(result: T): void;        // reload / navigate / onSaved(detail)
> }): Promise&lt;void&gt;;
> ```
> Saves about 100 lines.
> 
> **Behaviour differences to decide on explicitly:**
> - **When the error clears.** Admin `report()` clears the error on success (`users.ts:39`). The detail views clear it before the call (`requests/detail.ts:58`). `departments.ts` create and `budgets.ts` never set a busy state, so double submits are possible today. A uniform "clear before, busy during" approach is arguably a fix, but it is a small behaviour change.
> - **Catalogs uses two error boxes.** A failed POST goes to the form's own error box (`catalogs.ts:200,297`), while a PATCH goes to the page box. Keep this by passing the right `error`.
> 
> ### 2.3 Admin screens
> 
> | Duplication | Evidence |
> |---|---|
> | Page shell: `errorBox()`, empty `body`, `main.mx-auto max-w-* space-y-4 p-6 &gt; pageTitle, error, body` | `users.ts:23-31`, `departments.ts:22-30`, `parameters.ts:19-28`, `catalogs.ts:99-111`, `budgets.ts:23,62-69` |
> | `report(ok, failure)` closure (identical, 4 lines each) | `users.ts:37-40`, `departments.ts:36-39`, `budgets.ts:91-94`, `catalogs.ts:112-115`; `parameters.ts:54-62` inlines the same logic; the `Report` type is redeclared at `catalogs.ts:134` and inline 3 more times (`users.ts:51,114`, `budgets.ts:153`) |
> | Row values read through `closest('tr').querySelector…` | `users.ts:121-131` (positional `boxes[0]`/`boxes[1]`), `budgets.ts:163-165` (`data-field`), `catalogs.ts:153-160` (positional `checks[0]`/`[1]`), `catalogs.ts:239-248` (positional `texts[0..2]`), `parameters.ts:53` |
> | Small cell inputs `'rounded-lg border px-3 py-1.5'` | `users.ts:67`, `budgets.ts:25,30,138`, `catalogs.ts:25`, `parameters.ts:41`, `authorize-panel.ts:49` |
> 
> **Proposed `src/components/admin-page.ts`** (or `views/admin/shell.ts`)
> ```ts
> export function adminPage(container: HTMLElement, o: {
>   title: string; icon: IconName; width: 'max-w-3xl' | 'max-w-4xl' | 'max-w-5xl' | 'max-w-6xl';
>   intro?: string; before?: Node[];   // budgets' controls go before the error box
> }): { error: HTMLElement; body: HTMLElement; main: HTMLElement };
> ```
> Saves about 35 lines. The `report` closure disappears into `runAction`.
> 
> **Proposed `src/components/row-controls.ts`**
> ```ts
> /** One memoised set of controls per row, shared by the column cells and the save handler. */
> export function rowControls&lt;T extends object, C&gt;(make: (row: T) =&gt; C): (row: T) =&gt; C; // WeakMap
> ```
> The users view would look like this:
> ```ts
> const ctl = rowControls((u) =&gt; ({ department: select(...), admin: checkbox(...), active: checkbox(...) }));
> // cell: (u) =&gt; ctl(u).department
> // save reads ctl(u).admin.checked
> ```
> This removes every positional `querySelector` with no change to the DOM, so tests are unaffected. Line savings are small (about 10); the value is robustness.
> 
> ### 2.4 Form field builders
> 
> | Duplicate | Evidence |
> |---|---|
> | `labelled(label, id, control, hint?)` (identical) | `requests/form.ts:19-26`, `settlements/line-form.ts:16-23` |
> | Same idea under other names | `catalogs.ts:47-63` `field()` (hint class `mt-1 text-xs text-muted`), `reports.ts:93-97` `label()`, inline in `departments.ts:117-124`, `budgets.ts:45-60`, both observe forms (`requests/detail.ts:158-162`, `settlements/detail.ts:401-405`), `auth-form.ts:31-35` |
> | `'block text-sm font-medium'` label class | 11 occurrences in 9 files |
> | `el('textarea'/'input', {class: inputClass, attrs: {id,...}})` followed by `.value = ...` | `requests/form.ts:54-86`, `line-form.ts:43-66` |
> 
> **Proposed `src/components/form.ts`**
> ```ts
> export function field(label: string, id: string, control: HTMLElement,
>   o?: { hint?: string; class?: string }): HTMLElement;   // div &gt; label[for] + control (+ p.hint)
> export function input(id: string, attrs?: Record&lt;string,string&gt;, value?: string): HTMLInputElement;
> export function textarea(id: string, rows: number, value?: string): HTMLTextAreaElement;
> export function select(o: {
>   options: { value: string; label: string }[]; placeholder?: string;
>   id?: string; ariaLabel?: string; value?: string; size?: 'md' | 'sm';
> }): HTMLSelectElement;
> export function formCard(children: Node[], o?: { title?: string; card?: boolean }): HTMLFormElement; // novalidate
> ```
> Select builders that would use `select()`: `users.ts:64-77`, `departments.ts:42-50`, `budgets.ts:29-33,35-39`, `requests/form.ts:66-71`, `line-form.ts:37-42,57-62`, `authorize-panel.ts:48-60` (14 `el('option'` calls in total). `novalidate: ''` appears in 10 forms.
> 
> Keep `field()` returning the wrapper as the control's direct parent; `settlements.test.ts:350` reads `.parentElement`. Saves about 80 lines.
> 
> ### 2.5 Auth views
> 
> | Duplicate | Evidence |
> |---|---|
> | `main.screenClass &gt; h1.text-2xl + ... + p.text-sm &gt; a.linkClass` | `login.ts:86-103`, `register.ts:76-85`, `recover.ts:53-62`, `new-password.ts:20-25`, `simple-views.ts:7-13` (`messageCard`) |
> | `form.space-y-4[novalidate] &gt; rows, error, (info), submit` | `login.ts:27-35`, `register.ts:33-40`, `recover.ts:21-26`, `new-password.ts:47-52` |
> | Busy plus try/catch/finally runner | `login.ts:53-62`, `recover.ts:28-39`, `new-password.ts:53-68`; `register.ts:64-73` uses `.then/.finally` with **no catch** (see 3.3) |
> | Zod "first issue" to message | `login.ts:73`, `register.ts:48`, `recover.ts:47`, `new-password.ts:74` |
> | Status `info` paragraph | `register.ts:31`, `recover.ts:19` |
> 
> **Proposed `src/components/screen.ts`, plus `submitAuth` in `views/auth-form.ts`**
> ```ts
> export function screen(title: string, children: Node[], o?: { logo?: IconName }): HTMLElement; // also replaces messageCard
> export function statusLine(): HTMLElement;          // p.text-sm.text-success[role=status]
> export function firstIssue&lt;K extends string&gt;(error: ZodError, map: Record&lt;K,string&gt;): string;
> export function submitAuth(button: HTMLButtonElement, error: HTMLElement,
>   action: () =&gt; Promise&lt;AuthResult&gt;, onOk?: (r: AuthResult) =&gt; void): Promise&lt;void&gt;;
> ```
> Saves about 50 lines. Keep exactly one `role=alert` and one `role=status` per screen.
> 
> ### 2.6 Headings, cards, pills and page shells
> 
> | Pattern | Count / evidence | Proposal |
> |---|---|---|
> | `h1 'text-2xl font-semibold'` without an icon | 10 (detail views, forms, auth, simple views, home) | `heading(text, 1|2|3)` in `components/page.ts` |
> | `h2 'text-lg font-medium'` | 12 | the same `heading()` |
> | Card literal `'rounded-xl border bg-surface p-4 shadow-sm'` (identical to `cardClass` in `ui.ts:57`) | `requests/detail.ts:107,154`, `settlements/detail.ts:125,368,397`, `line-form.ts:95`, `authorize-panel.ts:129` | use `cardClass` (pure substitution) |
> | `main 'mx-auto max-w-* space-y-4 p-6'` | 13 files | `page(width, children)` |
> | Pills (`rounded px-2 py-0.5 text-xs font-medium` plus a tone) | `status-badge.ts:15`, `settlements/detail.ts:249` (outside window), `departments.ts:95` (no manager), `settlements/list.ts:34` (overdue), `admin/index.ts:97` (stat chip) | `pill(text, tone: 'warning'|'danger'|'muted'|..., attrs?)` |
> | `el('button') + text + prepend(icon(...))` where `button(text, {icon})` already exists (`ui.ts:37`) | `requests/detail.ts:85-90,95-100,145-150`, `requests/form.ts:89-94`, `settlements/detail.ts:102-107,112-117,388-393`, `line-form.ts:67-72`, `authorize-panel.ts:74-79` | use `button()`; the DOM (icon then text node) and the accessible name stay identical |
> | Section with heading and table | `inbox.ts:37-47`, `home.ts:82-93`, `authorize-panel.ts:134-145`, `reports.ts:51-68` | `tableSection(title, columns, rows, empty, level?)` |
> 
> Saves about 60 lines.
> 
> ### Summary of savings
> 
> | Component | Lines saved (estimate) |
> |---|---|
> | `runAction` | about 100 |
> | `workflow` + `facts` | about 110 |
> | Form builders | about 80 |
> | Admin page + `rowControls` | about 45 |
> | Auth screen + submit | about 50 |
> | Headings, cards, pills, `button()` | about 60 |
> | Dead code | about 25 |
> | **Total** | **about 470 (around 8-9% of production code)** |
> 
> ---
> 
> ## 3. Clean-code issues
> 
> ### 3.1 Long functions
> - `settlements/detail.ts` `renderDetail` (57-197, about 140 lines): it builds actions, facts, notices, the sections list and the line table context. Splitting it falls out naturally from 2.1 plus `settlementNotices(detail)`.
>   - `reloadWith = () =&gt; reload()` (155) is a pointless wrapper.
>   - The cast `(detail.allowedActions as string[])` at 69 is unnecessary, since `'observe'` is a `SettlementAction`.
>   - `detail.closing.result === 'OUT_OF_LIMIT'` is computed at 120, 165 and `authorize-panel.ts:42`.
> - `requests/form.ts` `buildForm` (47-166, about 120 lines). It also uses an inline type import, `import('@provision/shared').RequestDetail`, at 50 instead of a top-level `type` import.
> - `departments.ts` (20-141): one closure nests `managerSelect`, `card` and the form. Extract them to module-level functions.
> - `budgets.ts` (21-129): the view mixes controls, the departments fetch and the table. `budgets.ts:35-43` writes into the view after it has been disposed (no `disposed` check, unlike `admin/index.ts:109-118`).
> - `authorize-panel.ts` (36-130), `reports.ts` (76-165).
> 
> ### 3.2 Brittle DOM querying
> Positional reads such as `boxes[0]`/`boxes[1]`, `texts[0..2]` and `checks[0]`/`[1]` break silently if a column is reordered: `users.ts:121-131`, `catalogs.ts:153-160,239-248`, `budgets.ts:163-165`, `parameters.ts:53`. They also silently fall back to the original values (`?? r.name`). The fix is `rowControls` (2.3).
> 
> ### 3.3 Inconsistent error handling
> - **Three styles are in use:**
>   - `showError(box,msg)`, which adds an icon: auth views and catalogs forms.
>   - `box.textContent = msg`: every other view.
>   - A bare `p.text-danger[role=alert]`: `async.ts:35-47`, `new-password.ts:28`.
>   
>   Standardise on `showError` (or rename it `setError`) and move `errorBox`/`showError` to `src/components/feedback.ts`. **Visual change:** non-auth errors would gain the error icon. Tests are unaffected.
> - **Bug:** `register.ts:64-73` has no `catch`. A thrown `signUp` (for example a network error) leaves an unhandled rejection and shows no message. `login.ts:57` and `recover.ts:34` handle this case.
> - Generic client-side validation messages: `requests/form.ts:139` (`es.errors.invalid`) and `line-form.ts:123` give no field-level hint. This is a UX point, not something to change in the refactor.
> - Busy and double-submit protection is inconsistent:
>   - None on `departments.ts:128-138`, `budgets.ts:162-198`, catalogs saves and adds, `parameters.ts:52`.
>   - None on settlement line remove, reject and upload (`settlements/detail.ts:278-283,310-326,342-362`).
>   - Present on users and detail actions.
>   
>   `runAction` fixes all of these at once.
> 
> ### 3.4 Accessibility bug that a test locks in
> `budgets.ts:142` builds the accessible name `` `${field} ${dept} ${line}` `` with the raw English key (`allocated`/`extension`). Use `es.admin.allocated`/`es.admin.extension` and update the test (`admin.test.ts`, which uses `'extension COMERCIAL Transporte'`).
> 
> ### 3.5 Where a pattern would genuinely help
> - **Command / action descriptor** (`runAction` plus `workflowActions`): it centralises confirm, lock, busy, toast and follow-up. This is the single biggest simplification.
> - **Template method for detail screens** is not recommended: the two screens differ enough (the line table, the closing panel) that composing small components (`factList`, `workflowActions`, `observeForm`, `heading`) is clearer than a base "detail page".
> - **Row view-model** (`rowControls`): this replaces DOM-as-state in the admin tables.
> - **Factory for page shells** (`adminPage`, `screen`, `page`).
> - **Not needed:** the store/observer (`store.ts`), router and guards are already clean. Leave them alone.
> 
> ---
> 
> ## 4. Ranked plan (value against risk)
> 
> | Rank | Change | Value | Risk | Test impact |
> |---|---|---|---|---|
> | 1 | Move `errorBox`/`showError` to `components/feedback.ts`; use `cardClass` and `button()` where literals or `el('button')+prepend` are used today | Medium | Very low | None |
> | 2 | Remove dead code: i18n keys (1.1), icons (1.3), the `summary` CSS, `dataset.userId`, the `createSupabaseAuth` export | Low–medium | Very low | None |
> | 3 | `runAction` helper replacing about 21 call sites | High | Low–medium (decide when errors clear; busy added where missing) | None expected |
> | 4 | `facts.ts` + `workflow.ts` (actions bar and observe form) for both detail views and the authorize panel | High | Medium (e2e `fact()` structure, the blocked-submit quirk, return/revert navigation, request edit link) | None if the structure is kept |
> | 5 | Form builders (`field`, `select`, `input`, `formCard`) | Medium–high | Low–medium (keep the `.parentElement` wrapper, label `for`/`id`, `hidden` on the wrapper) | None |
> | 6 | `rowControls` for admin tables + `adminPage` shell | Medium (robustness) | Low | None |
> | 7 | Auth `screen` / `submitAuth`; fix the missing catch in `register.ts` | Medium | Low (one alert, one status) | None |
> | 8 | Headings, pills, `page()`, `tableSection` | Low–medium | Low (keep heading levels: tests and e2e query headings by name) | None |
> | 9 | Fix the budget accessible name (3.4) | Accessibility fix | Low | Update `admin.test.ts` |
> | 10 | Optional: drop `requestListView` inbox mode, `Store.update`, merge duplicate i18n values | Low | Medium | Test edits |</result>
> <usage><subagent_tokens>185476</subagent_tokens><tool_uses>28</tool_uses><duration_ms>284639</duration_ms></usage>
> </task-notification>

### 2026-12-10T21:07:45.167Z

> <task-notification>
> <task-id>a4d80fd37590f1673</task-id>
> <tool-use-id>toolu_01A3JMdmxnWxQA6sHtEYXcxH</tool-use-id>
> <output-file>/tmp/claude-1000/-home-adra-Documents-Projects-provision-fondos/97331d4b-7fc1-4882-9d06-4acb33d5676d/tasks/a4d80fd37590f1673.output</output-file>
> <status>completed</status>
> <summary>Agent "Audit API and shared code" finished</summary>
> <note>A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once.</note>
> <result># Audit: apps/api and packages/shared, read-only
> 
> Every item below was confirmed by grepping `apps/api/{src,test,prisma}`, `apps/web/src` (`.test.ts` files and `test/fakes.ts` counted apart) and `e2e/`. I found no `any` in either package. Line numbers are per file. Line savings are estimates.
> 
> ## 1. Dead or legacy code
> 
> **The two recent removals are clean**
> - **Re-hire:** commit 6b05bdb removed the route, service and repository code completely. What remains is `AdminRepository.activeEmailTaken` (admin.repository.ts:23), which enforces the new rule from decision 0022, so it is not leftover.
> - **Admin password change:** nothing is left in the API or shared code. "password" now only appears in the seed scripts and in `credentialsSchema`/`newPasswordSchema` (shared/auth.ts), which the web uses.
> - **Reimbursement/deduction cards:** the web no longer reads them, but the API still sends them.
>   - `dashboardSchema.reimbursements/deductions` (shared/reports.ts:62-63) are computed in reports.service.ts:220-226 and 243-244. Only `apps/web/src/test/fakes.ts:230-231` and `apps/api/test/reports.spec.ts:209-211` use them.
>   - `settlementsReportSchema.reimbursements/deductions` (reports.ts:50-51, built in reports.service.ts:134-135, 155-161 and 177-178) are also never read by the web. Only fakes.ts:267-268 and reports.spec.ts:215-220 use them.
>   - **Risk:** decision 0021 says "La API sigue devolviendo esas cifras". Removing them (about 25 lines plus `adjustmentTotalSchema`) means changing that decision first.
> 
> **Confirmed dead (low risk)**
> 
> | Item | Evidence |
> |---|---|
> | `RequestsRepository.findById` (requests.repository.ts:129-131) | Never called. The only `findById` call is in settlements.service.ts:186, on the settlements repository. |
> | `Clock` in AdminModule providers (admin.module.ts:8) | `AdminService` doesn't inject `Clock`. |
> | `BudgetStatus` enum (enums/index.ts:34) | Used nowhere. Code uses a literal `0` instead (see section 3). |
> | `MoneyString` type (money.ts:12) | Used nowhere. |
> | `moneyStringSchema`, `vatStringSchema`, `wholeAmountSchema`, `roleSchema`, `requestActionSchema`, `settlementActionSchema`, `*SummarySchema`, `settlementLineSchema`, `settlementTotalsSchema`, `settlementClosingSchema`, `accountingEntrySchema`, `assignmentLineSchema`, `statusTotalSchema`, `departmentTotalSchema`, `lineTotalSchema`, `SettlementClosing`, `SettlementTotals`, `AssignmentLine` | Only used inside shared, so the `export` can go. |
> | API exports only used in their own file: `Actor`, `Transition`, `RequestFacts`, `BudgetAvailability`, `ClosingEntryInput`, `ReceiptMime`, `ReceiptUpload`, `ReportRequestRow`, `Resolution`, `RoleFacts`, `SettlementActor`, `SettlementSource`, `SettlementTransition`, `SettlementFigures`, `TotalsLine`, `SIGNED_URL_SECONDS` | The `export` keyword can go. `transitionsFor`, `REQUEST_/SETTLEMENT_TRANSITIONS` and the three `*Strategy` constants are exported only for specs. |
> | `hasSettlements: z.boolean().default(true)` "for older APIs" (roles.ts:36) | Compatibility shim. The API always sends the field (me.controller.ts:30). |
> | `"collection": "@nestjs/schematics"` (nest-cli.json:3) | That package isn't installed. It only matters for `nest g`. |
> | i18n key `admin.hasAccess` (web es.ts:314) | No view uses it. |
> 
> **Fields and inputs only tests use**
> - **User response fields:** `managesDepartment`, `hasAccess`, `documentType`, `documentNumber` (admin.ts:10-17) and `Department.managerName` (admin.ts:41) are only set in `views/admin/admin.test.ts` fixtures.
> - **User update fields:** `firstName`, `lastName1`, `lastName2`, `documentType`, `documentNumber` in `userUpdateSchema` (admin.ts:29-33) are never sent by the web, which only PATCHes `departmentId`, `isAdmin` and `status` (users.ts). Only `apps/api/test/admin.spec.ts:65` uses them.
> - Removing these shrinks the API contract, which is a product decision, not a pure refactor.
> 
> **Checked and not dead**
> - Every HTTP route is called by the web (receipt GET/POST, line DELETE and line reject included). `/health` is used by render.yaml.
> - Every package.json script is used by the Dockerfile, CI or the README.
> - `rxjs` is a peer dependency of Nest, `@swc/cli` is needed by the Nest swc builder, and `pg` is used by test/global-setup.ts and test/e2e-db.ts.
> - `settlementId` on the request detail is used by e2e/support.ts:147 and the API tests.
> 
> ## 2. Duplication that can be merged (ranked by value and risk)
> 
> 1. **Request and settlement repository plumbing: about 35 lines saved, low risk.**
>    - These are duplicated in requests.repository.ts and settlements.repository.ts:
>      - The `TxClient` type (14-17 and 22-25).
>      - `runInTransaction` (108-112 and 219-223).
>      - `addHistory` and `addObservation` (54-64 and 86-96), which differ only in `EntityType`.
>    - `RequestsTx.createSettlement` (requests.repository.ts:88-100) is the same as `SettlementsTx.createNext` (settlements.repository.ts:102-106).
>    - **Proposal:** a `src/common/workflow/workflow-log.ts` with `TxClient`, `addHistory(db, entity, …)`, `addObservation(db, entity, …)` and `openSettlement(db, requestId, creatorId)`, plus one `runReadCommitted(prisma, wrap)` helper.
> 
> 2. **Detail timeline: about 35 lines saved, low risk.**
>    - `detailExtras` is duplicated in requests.repository.ts:137-158 and settlements.repository.ts:244-261.
>    - The history and observation mapping is duplicated in requests.service.ts:291-292 and 305-318, and settlements.service.ts:426-427 and 456-468.
>    - **Proposal:** `timeline(prisma, entity, id)` in the repository layer and `toTimeline(extras)` in common. In shared, a `historyEntrySchema` and `observationEntrySchema`, since the same blocks appear in request.ts:72-89 and settlement.ts:167-178.
> 
> 3. **Build shared schemas from the enums: about 30 lines saved, low risk.** Zod is 4.6.7, so `z.enum(obj)` works.
>    - `roleSchema = z.enum(Role)` replaces roles.ts:18-25.
>    - `requestActionSchema = z.enum(RequestAction)` replaces request.ts:37-45.
>    - `settlementActionSchema = z.enum(SettlementAction)` replaces settlement.ts:41-51.
>    - `z.enum(ObservationOrigin)` replaces settlement.ts:60, and `z.enum(ClosingResult)` replaces settlement.ts:115.
> 
> 4. **Shared primitives and schemas: about 25 lines saved, low risk.** This also fixes the CLAUDE.md rule against duplicated schemas.
>    - `dateString` is repeated in reports.ts:3, request.ts:3 and settlement.ts:4.
>    - The money regex is repeated in money.ts:9, admin.ts:54 and settlement.ts:9.
>    - The account regex `^\d{3,10}$` is repeated in catalogs.ts:39 and 62-64.
>    - The `{id, name}` shape for requester and department is repeated in roles.ts:33, request.ts:53-54 and settlement.ts:61-62.
>    - `settlementOptionsSchema` (settlement.ts:184-199) can become `documentTypeSchema.omit({ inUse: true })` plus `expenseTypeSchema.pick(...)`.
>    - **Proposal:** a `shared/src/primitives.ts`.
> 
> 5. **Reports grouping: about 45 lines saved, medium risk** (the output is tested by reports.spec.ts).
>    - `requests()` (reports.service.ts:64-118) and `settlements()` (125-180) repeat the same byDepartment upsert, byLine upsert and the final sort and format.
>    - The adjustment totals are computed twice: lines 155-161 and `adjusted` at 220-226.
>    - **Proposal:** `addToDepartment(map, department, amount)`, `addToLine(map, breakdownId, lineId, label, amount)` and `formatGroups(byStatus, byDepartment, byLine)`. `addAuthorized` (248-270) can reuse `addToLine`.
> 
> 6. **Settlement figures mapping: about 14 lines saved, low risk.**
>    - The same `lines.map(l =&gt; ({status, totalAmount, isRefund: l.documentType.isRefund}))` appears in settlements.service.ts:473-482, closing/authorize.ts:44-51 and reports.service.ts:41-50.
>    - **Proposal:** `figuresOfLines(lines, requestAmount)` in settlement-totals.ts. The extra active-only filter at authorize.ts:41 is redundant, because `computeFigures` already skips rejected lines.
> 
> 7. **Budget line helpers: about 15 lines saved, low risk.**
>    - `RequestsRepository.lineOptions` (requests.repository.ts:175-181) is the same query as `SettlementsRepository.budgetLineOptions` (settlements.repository.ts:275-281).
>    - The label `${breakdown} · ${line}` is built in 5 places: requests.service.ts:81, settlements.service.ts:419 and 528, reports.service.ts:93 and 260.
>    - The balance formula (allocated + extension - used) is written 4 times: admin.service.ts:154, authorize.ts:61, settlements.service.ts:420, plus the policy.
>    - **Proposal:** `budgetLineLabel()` and `availableOf(line)` in budget-availability.policy.ts, so this business rule lives in one place.
> 
> 8. **Parameter reads: about 10 lines saved, low risk.**
>    - `intParameter` is duplicated in requests.repository.ts:82-85 and 171-173.
>    - `stringParameter` is duplicated in settlements.repository.ts:140-143 and 263-265.
>    - The `key` is typed as `string`.
>    - **Proposal:** `readParameter(db, key: ParameterKey)`.
> 
> 9. **Actor checks: about 18 lines saved, low risk.**
>    - The REQUESTER, AREA_MANAGER and CONTROL branches of `isActor` are the same in request-transitions.ts:53-72 and settlement-transitions.ts:140-157.
>    - **Proposal:** `common/workflow/actors.ts`, with TREASURY added only for requests.
> 
> 10. **Repeated role arrays: about 6 lines saved, low risk.**
>     - `ANY_BUSINESS_ROLE` is identical in requests.controller.ts:29, catalogs.controller.ts:23 and reports.controller.ts:16. The settlements version (settlements.controller.ts:37) leaves out Treasury on purpose (decision 0020).
>     - **Proposal:** export `BUSINESS_ROLES` and `SETTLEMENT_ROLES` from auth/decorators.ts.
> 
> 11. **Settlement lock, resolve, 403 and 409 block: about 8 lines saved, low risk.**
>     - The same block appears in settlements.service.ts:121-126 (`perform`) and 161-166 (`authorize`).
>     - **Proposal:** a private `lockForTransition(tx, user, id, action)` that returns `{ row, transition }`.
> 
> 12. **Person mapping: about 30 lines saved, low risk.**
>     - `PersonRecord` and `toRecord` (people.repository.ts:6-18 and 81-106) re-declare the Prisma payload. admin.repository.ts:5 already uses `Prisma.PersonGetPayload` with the same include (people.repository.ts:20).
>     - `AuthService.toCurrentUser` (auth.service.ts:50-52) re-implements `fullName()` from common/people/full-name.ts.
>     - `admin.service.ts:37` has a third version, `personName`, that leaves out `lastName2`. Merging it would change `managerName`, which no client reads.
> 
> 13. **Small ones.**
>     - catalogs.service.ts: the document-type mapping is repeated 3 times (lines 30-36, 41 and 61).
>     - test/global-setup.ts:16-20 and test/e2e-db.ts:16-20 have the same drop/create database code.
>     - The local hosts list is in both prisma/reset-core.ts:4 and test/db-urls.ts:25.
> 
> **Not recommended:** merging the action routes into one `POST :id/:action`. It would drop the per-route `@Roles` guard, so an out-of-scope call would return 404 instead of 403. That changes behaviour.
> 
> ## 3. Clean code and CLAUDE.md violations
> 
> - **Duplicated validation**
>   - The "Observation is required" checks (requests.service.ts:158 and settlements.service.ts:329-331) can't trigger, because the controller already validates `observationInputSchema` with `min(1)`.
>   - The size check at settlements.service.ts:237-239 repeats multer's `fileSize` limit (settlements.controller.ts:101). Multer already maps that to a 413, which reports.spec.ts:526 asserts.
>   - `budgetStatusSchema` uses `min(0).max(1)` (admin.ts:94) instead of `BudgetStatus`. `userUpdateSchema` uses `documentType min(1).max(3)` (admin.ts:32) instead of `IdentityDocumentType`.
> - **Floating-point money:** money.ts:10 uses `Number(value) &gt; 0`. It is only a positivity check, but `/[1-9]/.test(value)` would do it without a float.
> - **Magic numbers instead of the shared enums**
>   - Budget status `0`: requests.repository.ts:77 and 177, settlements.repository.ts:156 and 277.
>   - Settlement status `0` / `not: 4`: requests.repository.ts:95, 148 and settlements.repository.ts:104, reports.repository.ts:77.
>   - Line status `1` / `0`: settlements.repository.ts:135 and 202.
>   - Person status `0`: auth.service.ts:57, admin.repository.ts:25 and 37.
>   - Adjustment type strings `'REEMBOLSO'` / `'DESCUENTO'`: reports.service.ts:155, 158, 243 and 244.
>   - Observation origins `'AREA'` / `'CONTROL'`: settlements.repository.ts:294.
> - **Long functions**
>   - `closeSettlement`: about 67 lines (authorize.ts:33-100).
>   - `ReportsService.dashboard`: about 60 lines (reports.service.ts:187-246). `requests()` and `settlements()` are about 55 each.
>   - `SettlementsService.toDetail`: about 47 lines (424-470). The whole file is 536 lines; the mappers (`toSummary`, `toDetail`, `toLineView`, `closingView`) could move into a `settlement.mapper.ts`.
> - **Thin controller and repository rules**
>   - `MeController` builds the response itself (me.controller.ts:22-31); it could be `AuthService.profile(user)`.
>   - `settlements.controller.ts:108` throws a business 422 from the controller.
>   - `HealthController` queries Prisma directly (health.controller.ts:18), against the "only repositories" comment at prisma.service.ts:7.
>   - `admin.controller.ts:66` and `:101` use an inline type and `z.infer` where shared types should be exported.
> - **Non-atomic write (behaviour today):** `RequestsService.create` writes the request (requests.service.ts:99) and its first history row in a separate transaction (110-112). A failure between the two leaves a request with no history.
> - **Unreachable or misnamed code**
>   - The `transitionFor` undefined check (requests.service.ts:224-225) can't trigger, because `action` is typed.
>   - `departmentWithManager` (requests.repository.ts:161) doesn't load the manager.
>   - `AdminService.updateDepartment` re-lists every department to return just one.
> - **Versions:** `zod` is `latest` in shared but `^4.6.7` in the API, and `"vitest": "latest"` is unpinned. Pinning them is lower risk.
> 
> ## Suggested order
> 1. Remove the dead items in the "Confirmed dead" table (no risk).
> 2. Section 2 items 1-4, 6-11 and 13 (about 200 lines, low risk, already covered by the integration tests).
> 3. Section 2 items 5 and 12 (medium risk).
> 4. Section 3 enum and validation fixes (clarity, not fewer lines).
> 5. Only after a decision: drop the reimbursement/deduction report fields (decision 0021) and the user fields only tests use. Both change the API contract, so the web fixtures and API tests listed above must change with them.</result>
> <usage><subagent_tokens>192772</subagent_tokens><tool_uses>44</tool_uses><duration_ms>319727</duration_ms></usage>
> </task-notification>

### 2026-12-10T21:11:18.045Z

> <task-notification>
> <task-id>ac66cd47b7e0e6d74</task-id>
> <tool-use-id>toolu_016i2DyhjTU5QXZPUKW8mvgj</tool-use-id>
> <output-file>/tmp/claude-1000/-home-adra-Documents-Projects-provision-fondos/97331d4b-7fc1-4882-9d06-4acb33d5676d/tasks/ac66cd47b7e0e6d74.output</output-file>
> <status>completed</status>
> <summary>Agent "Audit tests and deployment files" finished</summary>
> <note>A task-notification fires each time this agent stops with no live background children of its own. The user can send it another message and resume it, so the same task-id may notify more than once.</note>
> <result># Audit of provision-fondos: tests (Part A) and deployment (Part B)
> 
> I only read files: no builds, no test runs, no changes. Line numbers are file line numbers. No `.only`, `.skip` or `.todo` exists anywhere.
> 
> ## Part A: Tests
> 
> ### Test counts (each `it.each` row and each e2e loop iteration counted as one test)
> 
> | Package | Files | Tests |
> |---|---|---|
> | apps/api unit (`src/**/*.spec.ts`) | 11 | 74 |
> | apps/api integration (`test/*.spec.ts`) | 10 | 138 |
> | **apps/api total** | 21 | **212** |
> | apps/web (`src/**/*.test.ts`) | 20 | **161** |
> | packages/shared | 2 | **4** |
> | e2e (`*.spec.ts`) | 9 | **20** |
> | **Total** | 52 | **397** |
> 
> - **API unit:** read-scope 6, roles 8, health 2, accounting 5, budget 5, request-transitions 13, adjustment 10, totals 3, settlement-transitions 16, spend-window 3, file-type 3.
> - **API integration:** admin 14, auth 13, catalogs 12, database 7, reports 11, requests 17, reset 2, seed-auth 1, settlement-closing 25, settlements 36.
> - **Web:** settlements 31, requests 17, login 12, progress 10, app 10, guards 8, router 8, catalogs 8, client 7, admin 7, reports 7, session 6, recover 6, nav 5, confirm 4, feedback 4, home 4, register 4, ui 2, store 1.
> - **e2e:** access-denied 3, adjustments 3, observations 3, smoke 4, auth 2, rejections 2, cancel 1, happy-path 1, recover-password 1.
> 
> ### A1. Tests that are wrong (the name says one thing, the assertion checks another, or it passes for the wrong reason)
> 
> 1. **/home/adra/Documents/Projects/provision-fondos/apps/api/test/database.spec.ts:104** "rejects non-integer request amounts and VAT above the total": only the amount `'10.50'` is tried. No VAT case exists.
>    - All its constraint checks use a bare `.rejects.toThrow()` (:60, :89-90, :121). Any database error would pass them.
>    - Fix: match the constraint or index name.
> 2. **/home/adra/Documents/Projects/provision-fondos/apps/api/test/catalogs.spec.ts:440** "stops offering a deactivated type … but keeps old ones valid": only "not offered" is asserted (:447). Nothing checks that old documents stay valid.
> 3. **/home/adra/Documents/Projects/provision-fondos/apps/api/test/admin.spec.ts:28** "lets Control read budgets but not change them": only the read is asserted. The "not change" part is actually tested in the loop at :19-26.
> 4. **/home/adra/Documents/Projects/provision-fondos/apps/api/test/reports.spec.ts:181** "groups requests by status, department and chosen line with exact amounts": `byStatus` is never asserted, and `byDepartment` only gets `departmentId` checked as a number (:188).
> 5. **/home/adra/Documents/Projects/provision-fondos/apps/api/test/reports.spec.ts:93-96, :125-133** pass because of the data, not because the code is right.
>    - The expected Control and Treasury counts are built from status filters only, and the settlements count for Treasury is hard-coded to `0`.
>    - But both people also hold `AREA_MANAGER`, and `/home/adra/Documents/Projects/provision-fondos/apps/api/src/auth/read-scope.policy.ts:37-43` adds a department clause for that role.
>    - The tests pass only because nobody in CONTROL DE GESTION or TESORERIA has created a request. The first such row in the shared database breaks them.
> 6. **/home/adra/Documents/Projects/provision-fondos/apps/web/src/components/nav.test.ts:15** "shows the inbox to managers, Control and Treasury": `CONTROL` is never checked (:16-18).
> 7. **/home/adra/Documents/Projects/provision-fondos/apps/web/src/state/session.test.ts:71** "signs out locally and at the provider": only the local state is asserted (:77). There is no `expect(auth.calls).toContain('signout')`.
> 8. **/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/recover.test.ts:25** "answers the same whatever the account": only the success path runs. A failing `nextResult` is never tried.
> 9. **/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/requests/requests.test.ts:109** "shows no actions on a final request": it passes because the fixture defaults to `allowedActions: []` (`/home/adra/Documents/Projects/provision-fondos/apps/web/src/test/fakes.ts:136`). `status: 2` plays no part.
> 10. Tests in the wrong file or block (minor):
>     - `requests.test.ts:66` tests `requestDetailView` inside `describe('request list')`.
>     - The theme test sits in `/home/adra/Documents/Projects/provision-fondos/apps/web/src/components/confirm.test.ts:38-47`.
> 11. **/home/adra/Documents/Projects/provision-fondos/apps/api/src/modules/settlements/settlement-transitions.spec.ts:52**: the `as never` cast turns off type checking of the transition table. Authorize, Observe and Reject sources are never checked exhaustively; only the target status is (:92).
> 12. **/home/adra/Documents/Projects/provision-fondos/apps/api/src/modules/accounting/accounting-entries.spec.ts:58**: `[['50']].flat()` is just `['50']` (noise only).
> 
> ### A2. Swallowed errors, shared state left changed, order dependence
> 
> **Flow helpers never check status codes.** If one step fails, the next ones run with `settlementId === undefined`. The test then fails far from the cause (for example a 404 where it expected 422).
> 
> - `/home/adra/Documents/Projects/provision-fondos/apps/api/test/settlements.spec.ts:40-55, :65-72`
> - `/home/adra/Documents/Projects/provision-fondos/apps/api/test/settlement-closing.spec.ts:74-110, :384-397`. Only line creation is asserted, at :99.
> - `reports.spec.ts:44-71`
> - `catalogs.spec.ts:366-377, :508-532`
> 
> The e2e helpers already do this properly: `expectOk` in `/home/adra/Documents/Projects/provision-fondos/e2e/support.ts:146-155`.
> 
> **The requests spec changes the budget and never puts it back** (`/home/adra/Documents/Projects/provision-fondos/apps/api/test/requests.spec.ts:230-237`).
> 
> - It sets COMERCIAL 2026 line 1/1 to `extension: '5000'` through the API. The file has no restore step; its `afterAll` at :23-25 only closes the app.
> - The seed does not reset existing budget lines either: `update: {}` in `/home/adra/Documents/Projects/provision-fondos/apps/api/prisma/seed-core.ts:223, :235`. Parameters behave the same way (:207).
> - The same file asserts an absolute `available: '25000.00'` (:224). That only holds if every other file restored COMERCIAL's budget.
> - Vitest does not run files alphabetically. As far as I know its default order uses cached results and file size, and `fileParallelism: false` only runs them one at a time, so the order is not fixed.
> 
> **reset.spec wipes the whole shared database mid-run** (`/home/adra/Documents/Projects/provision-fondos/apps/api/test/reset.spec.ts:34`).
> 
> - It runs `TRUNCATE … RESTART IDENTITY` on every table. That hides any leak from files before it, and makes results depend on where it lands in the run.
> - Fix: give it its own database or run it last.
> 
> **Parameters are "restored" to a constant, not to the value they had** (fragile):
> 
> - `settlements.spec.ts:35` (`'0'`)
> - `reports.spec.ts:33-36`
> - `settlement-closing.spec.ts:47`
> - `catalogs.spec.ts:467-468`, which is also not inside `finally`.
> - `settlement-closing.spec.ts:102-106` changes the limit inside the helper without `try/finally`.
> 
> **Rows left behind in the shared database.**
> 
> - `admin.spec.ts:153-164` creates 2027 budgets, but its `afterAll` at :136-151 only restores the 2026 snapshot.
> - Departments LOGISTICA and COMPRAS are left in place (`admin.spec.ts:97, :107`).
> - People are left from `admin.spec.ts:39, :71, :84-87, :113`, `auth.spec.ts:184, :193, :221` and `database.spec.ts:59-65`.
> - `database.spec.ts:72-95` leaves a request and its settlements.
> - These are harmless today because the other files compare deltas. The exception is A1 item 5: any leftover row in TESORERIA or CONTROL DE GESTION breaks those counts.
> 
> **Cleanup only happens if the assertion passed:**
> 
> - `/home/adra/Documents/Projects/provision-fondos/apps/api/test/auth.spec.ts:121-125`: the TESORERIA member is deleted after the assertion. If it fails, the extra member stays.
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/reports/reports.test.ts:62-73`: `vi.useRealTimers()` sits at the end of the test body. On failure, the fake `Date` leaks into later tests. Move it to `afterEach`.
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/settlements/settlements.test.ts:274-292`: the `window.open` spy is only restored at the end of the body.
> - `/home/adra/Documents/Projects/provision-fondos/e2e/recover-password.spec.ts:38`: the seeded password is put back only at the end. If the test fails between :31 and :38, `usuario2` keeps the new password for the rest of the run. `access-denied.spec.ts:13` signs in as that user; it runs first alphabetically today, so it is only exposed if files are reordered or retried.
> 
> **Depends on earlier tests in the same file.** `reports.spec.ts:302-308` asserts `admin.executed.settlements &gt; 0`. Only the tests at :195-228 make that true, so this test fails when run alone with `-t`.
> 
> ### A3. Duplicated tests (what to keep)
> 
> 1. **One-open-settlement constraint, tested twice:** `settlements.spec.ts:359-367` and `/home/adra/Documents/Projects/provision-fondos/apps/api/test/database.spec.ts:68-95` test the same partial unique index.
>    - **Keep database.spec**: it also checks that a new settlement is allowed after a rejection. Delete the one in settlements.spec.
> 2. **Balance check:** `settlement-closing.spec.ts:222-232` "always balances debit and credit".
>    - `buildClosingEntries` already throws when entries don't balance (`accounting-entries.spec.ts:80-82`).
>    - The totals 200, 300 and 400 are already checked in full at :120-133 and :184-220. Only `299.99` and `300.01` are new, and the test costs 5 full request-to-authorize flows.
>    - **Fix:** move those two totals into the unit spec and drop the integration loop.
> 3. **Entry shapes:** `settlement-closing.spec.ts:204-220` checks the same shapes as `accounting-entries.spec.ts:49-64` (350 gives a 4650 credit of 50; 250 gives a 4650 debit of 50).
>    - **Keep the unit test for the shapes.** Keep one integration case for persistence; :184-202 already does that.
> 4. **Report access loop:** `reports.spec.ts:143-149` loops every role over all 3 reports.
>    - The tests at :101 and :138 already assert 200 for every role on `/reports/requests` and `/reports/settlements`.
>    - **Fix:** cut it down to `/reports/dashboard`.
> 5. **e2e API checks:** `/home/adra/Documents/Projects/provision-fondos/e2e/access-denied.spec.ts:19-32` mostly repeats integration assertions with the same roles and states:
> 
>    | e2e check | Already covered in |
>    |---|---|
>    | 401 without a token | `auth.spec.ts:128-132` |
>    | 403 on `/users` | `admin.spec.ts:19-26` |
>    | 403 when the requester approves | `requests.spec.ts:164` |
>    | 403 when the manager creates | `requests.spec.ts:50-54` |
>    | 409 on a second approval | `requests.spec.ts:178` |
>    | Treasury authorize → 403 | **not covered**: integration only has the manager case, at `requests.spec.ts:169` |
> 
>    - **Fix:** first move the Treasury-authorize 403 case into requests.spec. Then cut the e2e test down to the 401 wiring check.
> 6. **Register validation:** `/home/adra/Documents/Projects/provision-fondos/e2e/smoke.spec.ts:31-36` checks invalid-email validation on the register form.
>    - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/views/register.test.ts` has **no** invalid-email case; login has one at `login.test.ts:24-29`.
>    - **Fix:** add the case to register.test and remove it from e2e.
> 7. **Overlaps across layers to keep** (cheap, and they test the wiring):
>    - `app.test.ts:48-62` vs `guards.test.ts:19-34`
>    - `app.test.ts:104-109` vs `nav.test.ts:10-19`
>    - `smoke.spec.ts:26-29` vs `app.test.ts:64-67`
>    - `auth.spec.ts:112` vs `health.controller.spec.ts:35`: the first checks the global guard and the `@Public` decorator.
>    - The three "renders titles as text" XSS tests cover different views.
>    - None of these are permission duplicates to delete.
> 
> ### A4. Assertions that check little or cannot fail
> 
> - `/home/adra/Documents/Projects/provision-fondos/apps/api/test/admin.spec.ts:79` checks that `/users/:id/rehire` returns 404. That is a route that doesn't exist, so any typo also passes.
> - `/home/adra/Documents/Projects/provision-fondos/packages/shared/src/enums/enums.test.ts:13-17` cannot fail while `DEFAULT_PARAMETERS` is typed `Readonly&lt;Record&lt;ParameterKey,string&gt;&gt;` (`enums/index.ts:68`). Only an empty string would make it fail.
> - `enums.test.ts:5-11` checks 5 of the status codes, not all of them.
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/router/router.test.ts:69-75` only asserts `not.toThrow()`. It should assert the final path or content.
> - `/home/adra/Documents/Projects/provision-fondos/apps/web/src/api/client.test.ts:55-59` uses `.rejects.toThrow()`, which any error satisfies. It should assert the schema error.
> - `reports.spec.ts:167, :176, :227` assert `&gt; 0`. These pass with any data that already exists.
> - `reports.spec.ts:254-263`: the `arrayContaining` check adds nothing after the delta assertions above it.
> - `settlements.spec.ts:503-519`: the status of the replacement upload is not asserted, and nobody checks that the new path is stored.
> - `settlements.spec.ts:546`: `size &gt; 0` adds nothing next to :547-549.
> 
> ### A5. Repeated setup that could be shared
> 
> 1. **auth.spec repeats the test app setup.** `/home/adra/Documents/Projects/provision-fondos/apps/api/test/auth.spec.ts:52-81` copies `/home/adra/Documents/Projects/provision-fondos/apps/api/test/test-app.ts:72-95`.
>    - `createTestApp(controllers)` already accepts controllers, but no caller passes any.
>    - **Fix:** add a `sign(claims)` helper to `TestApp` and reuse it here.
> 2. **Request and delivery flow, plus the request body, repeated about 10 times:**
>    - `requests.spec.ts:5-14`
>    - `catalogs.spec.ts:366-377, 488-497, 508-520`
>    - `reports.spec.ts:44-58, 77-85, 232-243, 279-287`
>    - `settlements.spec.ts:40-55`
>    - `settlement-closing.spec.ts:74-88, 384-397`
> 
>    **Fix:** move `requestInput()`, `deliver()` and `sentToControl(docs)` into test-app.ts, with status assertions.
> 3. **Budget snapshot and restore, 4 copies:** `admin.spec.ts:127-151`, `catalogs.spec.ts:290-310`, `reports.spec.ts:16-32`, `settlement-closing.spec.ts:29-46`. requests.spec is missing it altogether.
>    - **Fix:** one `snapshotBudget(prisma)` helper that returns a restore function.
> 4. **`limite_diferencia` set and restore**, spread over settlements, reports, settlement-closing and catalogs.
>    - **Fix:** a `withParameter(key, value, fn)` helper that restores the previous value in `finally`.
> 5. **Web view `open()` helpers are near-copies:**
>    - `requests.test.ts:87-98`
>    - `settlements.test.ts:100-118`, `:374-383` and `:420-431` (twice in the same file)
>    - `catalogs.test.ts:25-43`
>    - **Fix:** move them to `test/fakes.ts`.
>    - The same `beforeEach` that creates the container appears in about 11 web files. A Vitest `setupFiles` entry could replace them.
> 6. **Smaller repeats:**
>    - `reports.test.ts:31-33, 41-44, 63-66, 77-80` repeat the render, settle and clear steps.
>    - `client.test.ts:67-75, 82-89` rebuild the client instead of using `make` (:7-13).
>    - Error bodies of the form `{statusCode, error:'x', message}` are repeated in many view tests.
> 7. **e2e:**
>    - `adjustments.spec.ts:36-42` changes the limit through the admin interface in both loop iterations. One can use `setDifferenceLimit` instead.
>    - `support.ts:137` fetches a new token on every `callApi`, which means about 5 sign-ins per `createSettlement`. Caching the token per email would remove most of them.
> 
> ## Part B: Deployment
> 
> Context from decision 0012: the API runs on Bun because `@provision/shared` is published as TypeScript source. So "compile and run on Node" or distroless images are out of scope.
> 
> ### Dockerfile and .dockerignore
> 
> 1. **Multi-stage build with production-only dependencies.** Biggest win, medium risk.
>    - Today `bun install --frozen-lockfile` (Dockerfile:9) installs every workspace's dependencies, dev ones included, plus the web app's runtime dependencies.
>    - Large packages on disk here: biome 84 MB (plus an 80 MB musl copy), rolldown bindings about 23 MB each, typescript 24 MB plus its 27 MB native build, happy-dom 18 MB, playwright-core 14 MB, lefthook 14 MB, lucide 36 MB, framer-motion 12 MB. node_modules/.bun is 940 MB on this machine.
>    - The runtime stage only needs: `apps/api/dist`, `apps/api/prisma/` (schema and migrations), `prisma.config.ts`, `packages/shared/src`, and the API's production dependencies.
>    - **Trap:** `prisma` is a devDependency (apps/api/package.json:40), but the CMD runs `prisma migrate deploy` at boot (Dockerfile:16). A `--production` install drops it and the container crashes on start. Move `prisma` to `dependencies` first.
>    - Check that Bun 1.4 supports `bun install --production --filter @provision/api`. Without `--filter`, `--production` still drops dev dependencies but keeps the web app's runtime packages.
>    - **Benefit:** likely several hundred MB smaller image and faster deploys. I did not build it, so this is not measured.
>    - **Risk:** a runtime file left out means a crash at boot. Pair this with a Docker build in CI (see the CI section).
> 2. **Pin the base image to `oven/bun:1.4.0`** (or `1.4.0-slim`) to match `.bun-version`.
>    - `oven/bun:1.4` (Dockerfile:2) floats, which goes against the reason decision 0012 gives for using Docker (same Bun version locally, in CI and in production).
>    - Slim still has `sh`; distroless would break the `sh -c` CMD.
>    - Risk: low.
> 3. **Shut down cleanly on Render's stop signal.** Low risk.
>    - `sh -c "… &amp;&amp; bun run --cwd apps/api start"` keeps `sh` as PID 1 with an extra `bun run` layer, so Render's stop signal (SIGTERM) never reaches the API. Render then waits and force-kills it.
>    - **Fix:** `WORKDIR /app/apps/api` with `CMD ["sh","-c","bunx prisma migrate deploy &amp;&amp; exec bun dist/main.js"]`.
>    - Also add `app.enableShutdownHooks()`, which is missing from `/home/adra/Documents/Projects/provision-fondos/apps/api/src/main.ts:7-12`. Without it, `PrismaService.onModuleDestroy` never runs on shutdown.
> 4. **Stop shipping tests in the image.**
>    - `apps/api/dist` contains compiled spec files (for example `dist/health/health.controller.spec.js`, confirmed).
>    - `COPY apps/api apps/api` brings in `test/` and `vitest.config.ts`.
>    - `typeCheck: true` (nest-cli.json:5) type-checks `test/` too, because `apps/api/tsconfig.json:11` includes it.
>    - **Fix:** add a `tsconfig.build.json` that excludes `test`, `prisma`, `vitest.config.ts` and `**/*.spec.ts`. Nest CLI uses that file by default. Check that the SWC builder honours the exclude; otherwise use a `.swcrc`.
>    - Benefit: smaller dist and a faster type check during the build. Risk: low.
> 5. **Cache the Prisma client generation separately.**
>    - Copy only `apps/api/prisma` and `prisma.config.ts`, run `db:generate`, then copy `src`. Source edits then reuse the generate layer.
>    - A BuildKit cache mount for `~/.bun/install/cache` would also help, if Render's builder supports it (verify).
>    - Risk: low.
> 6. **Smaller build context.** Add these to `.dockerignore`:
>    - `.github`, `.claude`, `.agents`, `*.md`, `compose.yaml`, `typedoc.json`, `skills-lock.json`, `coverage`
>    - `apps/api/src/generated` (regenerated during the build anyway)
>    - `e2e/*` together with `!e2e/package.json`: that file is still needed for the frozen lockfile (Dockerfile:8).
>    - Risk: low.
> 7. **Health check.** Only change this if needless restarts actually happen.
>    - `/health` runs `SELECT 1` (`/home/adra/Documents/Projects/provision-fondos/apps/api/src/health/health.controller.ts:15-23`). Its comment calls it "liveness", but it is really a readiness check.
>    - A database outage makes Render restart a process that a restart can't fix.
>    - Splitting it (`/health` without the database for Render, `/health/ready` with it) has a downside: a deploy with a wrong `DATABASE_URL` would pass the check.
>    - Risk: medium.
> 8. **Migrations run on every boot.**
>    - Free instances spin down when idle, so every cold start runs `migrate deploy` through two `bun run` hops before the API listens. It also keeps the Prisma CLI (about 41 MB plus engines, studio and pglite) in the image.
>    - Alternatives: migrate from CI on main, or use Render's pre-deploy command (paid plans only, verify). Note that adding the production `DATABASE_URL` as a GitHub secret is your call.
>    - Risk: medium.
> 9. **Swagger is always mounted** (`main.ts:10`, plus `swagger-ui-dist` 12 MB). Gate it behind an env var only if `/docs` isn't needed in production, for example for a delivery review.
> 
> ### render.yaml
> 
> - **`autoDeployTrigger: commit`** (:8) deploys even when CI is red. `checksPass` waits for the GitHub checks. Risk: low; deploys just wait for CI.
> - **No `buildFilter`.** Docs-only and web-only commits rebuild and restart the API. Add paths:
>   - `apps/api/**`, `packages/shared/**`
>   - `Dockerfile`, `.dockerignore`
>   - `package.json`, `bun.lock`, `.bun-version`, `tsconfig.base.json`
> 
>   Risk: leaving out a path leads to a stale deploy.
> - `RECEIPTS_BUCKET` is not declared. It falls back to the default `justificantes` (.env.example:5-6); declaring it would make that explicit.
> 
> ### apps/web/vercel.json
> 
> - **Cache headers for the hashed assets.** There are no headers today. Vite emits content-hashed files in `/assets` (about 670 KB uncompressed: 404 K + 160 K + 80 K + 28 K).
>   - Add `/assets/(.*)` → `Cache-Control: public, max-age=31536000, immutable`, and leave `index.html` revalidating.
>   - I believe Vercel's default for static files is `max-age=0, must-revalidate` (verify).
>   - Benefit: repeat visits skip revalidating the assets. Risk: low, since the hash changes on every build.
> - **Skip web builds when nothing web-related changed.** An `ignoreCommand` using `VERCEL_GIT_PREVIOUS_SHA` can skip builds when only API or docs files changed.
> - **Duplicate type check on Vercel.** If the Vercel project uses the package build script (its dashboard settings aren't in the repo), `tsc --noEmit &amp;&amp; vite build` (apps/web/package.json:8) type-checks again on every deploy.
> - **No change needed to the bundle.** chart.js and motion are already loaded lazily (`charts.ts:71`, `motion.ts:2`), and lucide uses named imports (`icons.ts:46`).
> 
> ### .github/workflows/ci.yml
> 
> - **No dependency cache.** Both jobs run a cold `bun install` (:32, :65). Add `actions/cache` on `~/.bun/install/cache`, keyed on `hashFiles('bun.lock')`. Risk: none.
> - **Playwright browsers are downloaded every run** (:69-70). Cache `~/.cache/ms-playwright` keyed on the Playwright version; on a cache hit, only run `install-deps`. Risk: low.
> - **Builds repeat the type check:**
>   - `typecheck` (:35), then `build` (:37).
>   - `build:shared` is just `tsc --noEmit`, the same as its typecheck (packages/shared/package.json:12-13).
>   - The web build reruns `tsc`.
>   - `nest build` type-checks again.
>   - e2e rebuilds the API with its type check a third time (`/home/adra/Documents/Projects/provision-fondos/e2e/playwright.config.ts:20`).
>   - **Fix:** drop `build:shared` from the root `build` (package.json:18), make the web build `vite build`, and set Nest `typeCheck: false` while keeping the `typecheck` script.
>   - Risk: low to medium. Docker and Vercel builds would no longer type-check on their own, so pair this with `checksPass`.
> - **No `concurrency` group.** Superseded PR runs keep running; add `cancel-in-progress` for pull requests.
> - **No `timeout-minutes`.** A hung run can last until GitHub's default timeout.
> - **No Docker build in CI.** A broken Dockerfile is first seen on Render.
>   - **Fix:** add a path-filtered job that builds the image (buildx with the GitHub Actions cache), runs it against the Postgres service and calls `/health`.
>   - This is what makes item 1 of the Dockerfile section safe.
> - **Optional:**
>   - YAML anchors for the duplicated Postgres service (:11-23 and :44-56).
>   - Running e2e in parallel with `verify` (shorter wall time, but wasted minutes when `verify` fails).
> 
> ### Other configuration
> 
> - **lefthook.yml.** Every commit runs Biome over the whole repo and `tsc` on every workspace, one after the other.
>   - **Fix:** `parallel: true`, run Biome on `{staged_files}`, and move the type check to pre-push (CI repeats it anyway).
>   - Risk: type errors are caught later.
> - **Dependency versions.** Many dependencies are `"latest"`: root :30-31, API :17-19, :27-28, :32-43, web :21-26. Shared's `zod` is `latest` while the API and web use `^4.6.7`.
>   - Today `bun.lock` pins them. Regenerating the lock could jump major versions of Nest, Vite or Vitest. This is a production risk more than a speed issue.
> - **e2e configuration.**
>   - The web app is served by the Vite dev server (playwright.config.ts:28), so e2e never runs the production bundle. `vite build &amp;&amp; vite preview` would (it adds build time and still doesn't apply vercel.json rewrites).
>   - The API rebuild inside `webServer` (:20) gets faster on its own once the duplicate type checks above are removed.
> - **.env.example** matches the code. `SEED_PASSWORD` is only for seeding, and `VITE_*` values come from the repo root through `envDir: '../..'` (vite.config.ts:4).</result>
> <usage><subagent_tokens>233663</subagent_tokens><tool_uses>28</tool_uses><duration_ms>532594</duration_ms></usage>
> </task-notification>
