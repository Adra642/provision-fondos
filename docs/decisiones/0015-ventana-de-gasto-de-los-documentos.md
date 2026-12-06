# 0015. Fecha del documento fuera de la ventana de gasto

## Contexto
El dominio no decía si la fecha de un documento debe caer en el periodo de gasto de su solicitud ni si eso bloquea.

## Decisión
La ventana de gasto va de la fecha de entrega a la fecha máxima de gasto, ambas incluidas. Un documento fechado fuera de ella se guarda igualmente y se marca como "Fuera de plazo" en el detalle de la liquidación. No se bloquea: Control de Gestión decide si lo observa o lo rechaza, como ya ocurre con las liquidaciones vencidas (decisión 0007). La marca se calcula al leer; no se guarda, así que sigue siendo correcta si cambian las fechas.

## Consecuencias
- No se rechazan documentos con fecha futura; sigue sin haber ninguna validación que bloquee por fecha.
- Un documento marcado cuenta igual en los totales.
- Sustituye la nota de la decisión 0014 sobre la fecha del documento.
