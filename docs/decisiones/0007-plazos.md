# 0007. Cálculo de plazos

## Contexto
Faltaba la fecha base de los plazos.

## Decisión
fecha_max_gasto = fecha de entrega + dias_gasto; fecha_max_liquidacion = fecha_max_gasto + dias_extra_liquidacion, calculadas en 5→2. Antes se muestran estimadas desde fecha_necesidad. Vencida: hoy > fecha_max_liquidacion con la liquidación en 0 o 3 (origen AREA).

## Consecuencias
Solo marca, nunca bloquea.
