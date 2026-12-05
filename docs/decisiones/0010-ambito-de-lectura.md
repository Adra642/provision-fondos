# 0010. Ámbito de lectura por rol

## Contexto
Las listas, consultas y el cuadro de mando necesitan una regla única.

## Decisión
Unión de los roles: Usuario General lo suyo; Responsable, solicitudes de su departamento y liquidaciones de su departamento salvo las que están en 0; Control de Gestión, solicitudes en 1, 5 y 2 y liquidaciones que han llegado a Control (1, 6, 2, 3 con origen CONTROL y 4 rechazadas desde 6); Pagaduría, solicitudes en 5 y 2; Administrador, todo.

## Consecuencias
Una única función `ReadScopePolicy`. Sustituye al ámbito del proceso original, donde el responsable veía liquidaciones en 0 y 3.
