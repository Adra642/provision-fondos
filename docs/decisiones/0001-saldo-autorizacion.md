# 0001. Saldo al autorizar una solicitud

## Contexto
dominio.md dejaba como supuesto la fórmula de saldo (suma de líneas, estrictamente mayor).

## Decisión
Se autoriza si SUMA(imp_desglose + imp_ampliacion − imp_utilizado) de las líneas activas del departamento del solicitante en el año en curso es **mayor o igual** que el importe. La línea elegida es informativa y valor por defecto al imputar.

## Consecuencias
Un saldo exacto permite autorizar, igual que en el cierre de la liquidación. Se implementa solo en `BudgetAvailabilityPolicy`.
