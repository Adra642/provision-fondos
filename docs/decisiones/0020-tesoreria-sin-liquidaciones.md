# 0020. Tesorería no ve liquidaciones si no tiene a quién aprobar

Fecha: 2026-12-10. Estado: aceptada.

## Contexto

Tesorería no participa en el circuito de liquidación, pero su responsable es además Responsable de Área de `TESORERIA` (dominio §1) y por eso la interfaz le ofrecía las liquidaciones.

## Decisión

La web oculta las liquidaciones (menú, rutas, bandeja, Inicio y consultas) al responsable de Tesorería mientras en su departamento no haya otra persona activa ni quede una liquidación sin autorizar ni rechazar. `GET /me` lo indica con `hasSettlements`. Si es además Administrador, las ve.

## Consecuencias

- Cuando alguien se incorpora a `TESORERIA`, las liquidaciones vuelven a aparecer al recargar, para poder aprobarlas.
- No cambian los permisos ni el ámbito de lectura de la API (decisión 0010): es una decisión de interfaz.
