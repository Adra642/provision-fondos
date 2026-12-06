# 0016. Cierre de la liquidación, consultas, cuadro de mando y catálogos

## Contexto
La Fase 5 autoriza liquidaciones, genera asientos y añade consultas y administración de catálogos. `docs/dominio.md` no fija el orden de las comprobaciones del cierre, cómo se agrupan las cifras del cuadro de mando ni qué se puede cambiar en los catálogos.

## Decisión
**Cierre (6→2, solo Control de Gestión)**
- Orden de comprobaciones: ámbito (404), actor (403), estado (409) y reglas (422): primero la diferencia contra el límite, después la imputación y por último el saldo de cada partida. Todo ocurre en una transacción: si algo falla no se guarda nada.
- El límite es inclusivo (−100 y 100 se aceptan; −100,01 y 100,01 dan 422) y se lee del parámetro `limite_diferencia`.
- Cada gasto activo se imputa a una partida del presupuesto activo del departamento del solicitante en el año en curso. Si Control no elige otra, se usa la partida de la solicitud (decisión 0001). Las devoluciones y los documentos rechazados no se imputan ni consumen presupuesto.
- Se suman los cargos por partida, se bloquean las filas de presupuesto en orden (desglose y línea) y cada partida debe tener saldo para sus cargos; un saldo igual es válido. Después sube `imp_utilizado`.
- Asientos según la decisión 0002, uno por documento activo. Si el asiento no cuadra, el cierre falla. El ajuste (reembolso o descuento) se guarda solo cuando la diferencia no es cero.
- La web deshabilita el botón de autorizar cuando la diferencia ya está fuera del límite; la API repite todas las comprobaciones.

**Cuadro de mando** (confirmado)
- Ejecutadas: liquidaciones autorizadas; el importe son sus gastos.
- En curso: solicitudes en 0, 1 o 5, más las entregadas cuya liquidación no está autorizada; y liquidaciones en 0, 1, 5 o 6.
- Observadas: solicitudes y liquidaciones en 3. Anuladas: solicitudes en 6. Rechazadas (4) es una tarjeta aparte, por entidad.
- Reembolsos y descuentos: cantidad e importe de las liquidaciones autorizadas.

**Consultas**
- Todas las cifras usan el mismo ámbito de lectura que las listas (decisión 0010); Pagaduría no ve liquidaciones.
- El filtro por fechas usa la fecha de la solicitud y la de apertura de la liquidación (la fecha del servidor de base de datos).
- En liquidaciones, el importe son los gastos de los documentos activos. Por partida solo cuentan las autorizadas, porque son las únicas con partida asignada.

**Catálogos y parámetros**
- Los catálogos los lee cualquier rol de negocio y solo los cambia el Administrador. Nada se borra: los tipos de gasto se desactivan.
- Un tipo de documento en uso solo permite cambiar su nombre, para no alterar el IVA ni el carácter de devolución de documentos ya registrados.
- Cada parámetro se valida según su tipo (enteros, importe con dos decimales, cuentas de 3 a 10 dígitos). Un cambio afecta a lo que se haga después; los asientos ya generados no se tocan.

## Consecuencias
- La liquidación autorizada es final y no puede revertirse.
- Cambiar una cuenta contable o el límite no reescribe cierres anteriores.
