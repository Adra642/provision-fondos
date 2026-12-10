# Exposición: guion y notas

## Antes de empezar (15 minutos)

- Abrir https://provision-fondos-api.onrender.com/health y esperar `{"status":"ok"}`.
- Abrir la web y comprobar que se puede entrar con `usuario@fondos.test`. Si Supabase está pausado, reactivarlo desde su panel.
- Tener la contraseña de los usuarios base a mano (la de `SEED_PASSWORD`; no está en el repositorio).
- Comprobar en Administración → Parámetros que el límite de diferencia es `0`.
- En local: `podman compose up -d` y una pasada de `bun run test` y `bun run test:e2e`.
- Una ventana de navegador (o perfil) por persona, para no cerrar sesión cada vez.
- Un PDF pequeño de ejemplo como justificante.

## 1. Demo (cinco perfiles)

Autorizar, entregar, rechazar, anular y eliminar documentos piden **Confirmar** en un diálogo. Cada persona ve en **Inicio** lo que tiene pendiente.

| Paso | Quién | Qué | Qué señalar |
| --- | --- | --- | --- |
| 1 | `usuario@` | Nueva solicitud de 300 € | Validación compartida; días máximos |
| 2 | `comercial@` | Bandeja → Observar | Observación obligatoria |
| 3 | `usuario@` | Editar, responder, guardar | Vuelve a "En edición" |
| 4 | `comercial@` | Aprobar | Historial con actor y hora |
| 5 | `control@` | Autorizar | Comprueba saldo; no reserva presupuesto |
| 6 | `tesoreria@` | Entregar fondos | Crea la liquidación en la misma transacción |
| 7 | `usuario@` | Factura de 300 € con justificante; enviar | Con límite 0 los documentos deben cuadrar |
| 8 | `comercial@` | Aprobar y enviar a Control | |
| 9 | `control@` | Autorizar liquidación | Imputación por documento y asientos |
| 10 | `control@` | Inicio (cuadro de mando y gráficos) y Consultas | Cada rol ve solo su ámbito |
| 11 | `usuario2@` | Pegar la URL de la solicitud | "No encontrado o no tienes acceso" |
| 12 | `usuario2@` | Ir a `/admin/usuarios` | "Sin acceso"; la API además responde 403 |
| 13 | `admin@` | Usuarios, presupuestos, parámetros | El administrador no crea solicitudes |

Si sobra tiempo: subir el límite a 100, liquidar 250 € de 300 (descuento) o 340 € (reembolso) y **devolver el límite a 0**.

Si falla producción, el mismo ciclo se enseña en local: `bunx playwright test happy-path.spec.ts --headed` desde `e2e/`.

## 2. Local y pruebas

Instalación del README. Niveles de prueba: unitarias de dominio (transiciones, saldo, diferencia, asientos), integración de la API contra PostgreSQL real (permisos, transacciones, concurrencia), web con happy-dom y E2E con Playwright. Explicar la limitación: las E2E usan un sustituto de Supabase (decisión 0018).

## 3. Stack y arquitectura

Diagrama del README. Puntos: SPA sin framework con router y store propios; API con controladores finos; Zod compartido; Supabase solo para identidad y archivos; nombres de la base de datos en español y código en inglés.

## 4. Vibe coding

`CLAUDE.md`, `docs/dominio.md`, skills, hook y `registro.md`. Ejemplos reales de correcciones:

- Un `db:migrate` pensado para la base local se aplicó a la remota, porque el `.env` apuntaba a ella. Desde entonces se comprueba `DATABASE_URL` antes, y las E2E fijan sus propias variables.
- Las E2E destaparon que, tras "Devolver al solicitante", la pantalla mostraba "sin acceso" aunque la acción había funcionado. Las pruebas unitarias no lo veían.
- La revisión manual (QA) llevó a exigir que los documentos cuadren exactamente (decisión 0017).

## 5. Deep-dive por alumno

Material para proyectar: https://adra642.github.io/provision-fondos-docs/

### Autenticación y permisos

- `auth/supabase-token.verifier.ts` (JWKS), `auth.guards.ts` (cerrado por defecto), `roles.service.ts` (única derivación de roles), `read-scope.policy.ts`.
- Los guards del router de la web son comodidad, no seguridad.
- RLS sin políticas: la clave pública no lee nada.
- Preguntas probables: ¿por qué 404 y no 403 para lo ajeno? (no revela qué ids existen). ¿Qué pasa al registrarse con un correo ya dado de alta? (se vincula tras confirmar el correo; por eso la confirmación es obligatoria).

### Máquina de estados

- Tablas en `apps/api/src/modules/requests/request-transitions.ts` y `settlements/settlement-transitions.ts`: acción, estados de origen, destino y actor.
- La misma tabla decide qué botones se ofrecen (`allowedActions`) y qué se permite.
- Cada transición: transacción, relectura con `FOR UPDATE`, comprobación de ámbito, actor y estado, historial.
- Preguntas probables: ¿qué pasa si dos personas actúan a la vez? (la segunda espera el bloqueo y recibe 409). ¿Por qué `origen_observacion`? (3 significa cosas distintas según observe el área o Control).

### Router SPA

- `apps/web/src/router/router.ts` y `guards.ts`; rutas en `app.ts`.
- History API: `pushState`, `popstate` e interceptación de clics en un solo listener.
- Antes de pintar se evalúan los guards; la vista anterior se limpia.
- El store (Observer) avisa de los cambios de sesión y el router vuelve a evaluar la ruta.
- Preguntas probables: ¿qué pasa al recargar una ruta? (Vercel reescribe a `index.html`). ¿Protegen los guards? (no, la API).
