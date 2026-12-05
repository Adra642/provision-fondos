# 0004. Nueva liquidación tras un rechazo

## Contexto
Tras rechazar una liquidación la solicitud sigue en estado 2 y debe poder liquidarse.

## Decisión
Los rechazos 5→4 y 6→4 crean en la misma transacción una nueva liquidación en estado 0 con el solicitante como creador. Un índice único parcial garantiza una sola liquidación no rechazada por solicitud.

## Consecuencias
Se elimina el endpoint de crear liquidación tras rechazo. Sustituye el supuesto de dominio.md.
