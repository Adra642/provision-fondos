# Permisos de la API

La API aplica tres controles, en este orden:

1. **Token:** firma, emisor, audiencia y caducidad del JWT de Supabase (JWKS). Sin token válido, 401. Solo `/health` es público.
2. **Rol:** se lee de la base de datos, nunca del token. Cada ruta declara sus roles; una ruta sin declaración responde 403. Una cuenta pendiente o inactiva solo accede a `/me`.
3. **Ámbito y estado:** lo que no se puede leer responde 404; una acción en un estado que no la admite, 409; una regla de negocio incumplida, 422.

Abreviaturas: **UG** Usuario General, **RA** Responsable de Área, **CG** Control de Gestión, **TE** Tesorería, **AD** Administrador.

## Rutas

| Ruta | Roles | Condición adicional |
| --- | --- | --- |
| `GET /health` | público | |
| `GET /me` | cualquier cuenta | |
| `GET /requests`, `GET /requests/:id` | UG, RA, CG, TE, AD | Ámbito de lectura |
| `GET /requests/options`, `POST /requests` | UG | El departamento debe tener responsable |
| `PUT /requests/:id`, `POST /requests/:id/cancel` | UG | Solicitante; estado 0 o 3 |
| `POST /requests/:id/{approve,observe,reject}` | RA | Responsable del departamento del solicitante; 0 o 3 |
| `POST /requests/:id/authorize` | CG | Estado 1 y saldo suficiente |
| `POST /requests/:id/deliver` | TE | Estado 5 |
| `GET /settlements`, `GET /settlements/:id`, `GET /settlements/:id/lines/:line/receipt` | UG, RA, CG, AD | Ámbito de lectura |
| `GET /settlements/options` | UG | |
| `POST`/`DELETE /settlements/:id/lines…`, subir justificante | UG | Solicitante; estado 0 o 3 (origen AREA) |
| `POST /settlements/:id/{edit,submit}` | UG | Solicitante |
| `POST /settlements/:id/{approve,revert,send,return}` | RA | Responsable del departamento del solicitante |
| `POST /settlements/:id/{observe,reject}` | RA, CG | RA en 5; CG en 6 |
| `POST /settlements/:id/authorize`, `…/lines/:line/reject` | CG | Estado 6 |
| `GET /reports/{requests,settlements,dashboard}` | UG, RA, CG, TE, AD | Solo cifras del ámbito |
| `GET /document-types`, `GET /expense-types` | UG, RA, CG, TE, AD | |
| `POST`/`PATCH` de tipos, `GET`/`PUT /parameters` | AD | |
| `/users…`, `/departments…`, `PUT /budgets/lines`, `PATCH /budgets/status` | AD | |
| `GET /budgets` | AD, CG | |

Las transiciones completas están en [dominio.md](dominio.md) §2 y §3.

## Ámbito de lectura

Una persona ve la unión de lo que le da cada rol (decisión 0010; `apps/api/src/auth/read-scope.policy.ts`).

| Rol | Solicitudes | Liquidaciones |
| --- | --- | --- |
| UG | Las suyas | Las suyas |
| RA | Las de su departamento | Las de su departamento, salvo en 0 |
| CG | En 1, 5 y 2 | En 1, 6 y 2, y las observadas o rechazadas por Control |
| TE | En 5 y 2 | Ninguna |
| AD | Todas | Todas |

## Revisión de seguridad (10 de diciembre de 2026)

| Comprobación | Resultado |
| --- | --- |
| Secretos en los archivos versionados | Ninguno encontrado |
| `innerHTML` y similares en el código | Ninguno |
| RLS sin políticas | Activado en las 16 tablas y en `_prisma_migrations` |
| Lectura con la clave pública en producción | Denegada (`42501`) en las tablas probadas |
| CORS en producción | Un origen ajeno no recibe cabecera de permiso |
| Producción sin token | 401 |

Swagger (`/docs`) es público a propósito, para la demo: describe las rutas, pero todas exigen token.
