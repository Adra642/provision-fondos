# 0002. Asientos contables al autorizar la liquidación

## Contexto
dominio.md solo decía que se generan asientos.

## Decisión
Haber cuenta_anticipo = importe de la solicitud; Debe cuenta_contable del tipo de gasto por cada gasto activo; Debe cuenta_tesoreria por cada devolución activa; la diferencia contra cuenta_personal (Haber si reembolso, Debe si descuento). El asiento siempre cuadra. Las devoluciones no llevan tipo de gasto ni línea presupuestaria.

## Consecuencias
Nuevo parámetro `cuenta_tesoreria`. Todos los asientos se generan al autorizar la liquidación; la entrega de fondos no contabiliza (S9).
