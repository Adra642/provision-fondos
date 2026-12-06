# 0013. Solicitudes: orden de comprobaciones, bandeja y administración mínima

## Contexto
La Fase 3 implementa el ciclo de la solicitud y la administración mínima. `docs/dominio.md` no fija el orden de los errores, qué entra en la bandeja ni el alcance exacto de la administración.

## Decisión
- Orden de comprobaciones en cada transición, dentro de una transacción que relee la fila con bloqueo: ámbito (404), actor (403), estado (409) y regla de negocio (422). Una solicitud fuera del ámbito de lectura se responde 404 para no revelar que existe.
- Bandeja (`/requests?inbox=true`): solicitudes con alguna acción de aprobar, autorizar o entregar disponible para la persona, más las observadas para su solicitante.
- Al editar una solicitud observada el solicitante puede escribir una respuesta, que se guarda en la última observación sin respuesta. Editar en estado 0 no genera historial.
- Las acciones permitidas (`allowedActions`) las calcula la API con la misma tabla de transiciones; la web solo las muestra.
- Administración mínima: los usuarios se crean solos al registrarse; el administrador completa su alta (departamento, rol de administrador, datos de identidad, baja) y registra reingresos. Un responsable de departamento no puede cambiar de departamento ni darse de baja sin reasignar antes al responsable. Los departamentos se crean y se les asigna responsable entre sus miembros activos; no se borran. Los presupuestos se editan por línea y año, sin bajar nunca del importe ya utilizado.
- Crear una solicitud exige que la partida exista en el presupuesto del departamento del año en curso.

## Consecuencias
- El Responsable de Control de Gestión, aunque tenga el rol de responsable de área, no puede aprobar solicitudes de otros departamentos.
- Los catálogos de partidas (desgloses y líneas nuevos) se cargan por semilla; la administración de catálogos llega en la Fase 5.
