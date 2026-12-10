# 0022. Sin reingreso: alta y baja sobre el mismo registro

Fecha: 2026-12-10. Estado: aceptada.

## Contexto

La especificación original da a quien reingresa un identificador nuevo. En la práctica, la acción «Reingreso» producía varios registros de la misma persona.

## Decisión

Se elimina el reingreso. El Administrador da de baja y reactiva a la persona marcando «Activo»; conserva `id_usuario`, historial y cuenta de acceso. No se puede reactivar un registro antiguo si otro activo usa el mismo correo.

## Consecuencias

- Nos apartamos de la especificación original.
- Las copias creadas antes quedan como registros inactivos.
