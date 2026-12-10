# 0021. El cuadro de mando no muestra reembolsos ni descuentos

Fecha: 2026-12-10. Estado: aceptada. Sustituye en parte a la decisión 0016.

## Contexto

Con el límite de diferencia en 0 (decisión 0017) las liquidaciones deben cuadrar, así que no hay reembolsos ni descuentos que mostrar.

## Decisión

Se quitan las tarjetas de reembolsos y descuentos del cuadro de mando.

## Consecuencias

- La API sigue devolviendo esas cifras y el cierre las sigue calculando si el Administrador amplía `limite_diferencia` (dominio §4).
