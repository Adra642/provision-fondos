# 0014. Liquidaciones: transiciones, documentos y justificantes

## Contexto
La Fase 4 implementa el ciclo de la liquidación hasta Control de Gestión. `docs/dominio.md` no fija qué ocurre con la observación en cada rama, si rechazar un documento pide motivo, cómo se guardan los justificantes ni qué entra en la bandeja de liquidaciones.

## Decisión
- Orden de comprobaciones igual que en la decisión 0013: ámbito (404), actor (403), estado (409) y regla de negocio (422), dentro de una transacción que relee la fila con bloqueo.
- `observe` y `reject` comparten URL para el responsable de área (liquidación en 5) y para Control de Gestión (en 6); la tabla de transiciones decide por el estado. Observar exige texto y se guarda como observación de la liquidación. Rechazar una liquidación no pide motivo.
- `origen_observacion` se fija al observar (AREA o CONTROL) y también al rechazar, porque el ámbito de lectura de Control reconoce las liquidaciones rechazadas por él. Se borra en cualquier otra transición.
- `send` cubre 1→6 y el reenvío 3 (origen CONTROL)→6. `return` es 3 (origen CONTROL)→0. `edit` es 3 (origen AREA)→0.
- El solicitante añade o elimina documentos en 0 y en 3 (origen AREA) sin cambiar el estado; también puede enviar directamente desde 3 (origen AREA), como dice la tabla del dominio. Los números de documento no se reutilizan.
- Rechazar un documento (solo Control, liquidación en 6) es irreversible, no pide motivo y lo deja fuera de los totales.
- Al revertir (1→0) se borran el aprobador y la fecha de aprobación.
- Una liquidación aparece en la bandeja de una persona cuando la API le permite alguna acción sobre ella. La bandeja de la web sigue cerrada al Usuario General; ese usuario trabaja desde `/liquidaciones`.
- Justificantes: se suben a la API (multipart, máximo 5 MB), que detecta el tipo por los primeros bytes (PDF, JPG o PNG) e ignora el nombre y el tipo declarado. Se guardan en el bucket privado `justificantes` con la ruta `liquidaciones/{id}/{detalle}-{uuid}.{ext}`. La descarga usa una URL firmada de 60 segundos que solo se entrega a quien puede leer la liquidación. Al sustituir o eliminar un documento se borra el archivo anterior; si el borrado falla, queda un archivo privado sin referencia.
- Totales provisionales (gastos, devoluciones y diferencia) se calculan en la API con `Decimal` sobre los documentos activos; la web solo los muestra.
- Una liquidación vencida (decisión 0007) solo se marca.

## Consecuencias
- La fecha del documento no se valida contra los plazos de la solicitud porque el dominio no lo define.
- El bucket `justificantes` debe existir como privado en cada proyecto de Supabase antes de subir archivos.
- La autorización final (6→2) y el cierre llegan en la Fase 5 y reutilizan los totales y la tabla de transiciones.
