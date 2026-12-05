# 0003. Rechazo de documentos individuales

## Contexto
El flujo original permite a Control de Gestión rechazar líneas, pero no fija el estado.

## Decisión
Solo Control de Gestión puede rechazar un documento, con la liquidación en estado 6. Es irreversible y el documento queda fuera de todos los cálculos.

## Consecuencias
El Responsable de Área no rechaza documentos; si hay un problema, observa o rechaza la liquidación.
