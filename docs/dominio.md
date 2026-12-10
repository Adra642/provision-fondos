# Reglas de dominio (fuente de verdad)

Si el código y este documento discrepan, se corrige el código o se registra una decisión en `docs/decisiones/`.

## 1. Roles

| Rol                 | Cómo se obtiene                                          | Qué hace                                                                          |
| ------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Usuario General     | Persona activa con departamento que no es su responsable ni administrador | Crea y anula solicitudes, rellena y envía liquidaciones                           |
| Responsable de Área | `departamento.id_persona = persona.id_usuario`           | Aprueba, observa o rechaza lo de sus subordinados. **No puede crear solicitudes** |
| Control de Gestión  | Responsable de `CONTROL DE GESTION`                      | Autoriza solicitudes y liquidaciones de todos los departamentos                   |
| Tesorería           | Responsable de `TESORERIA`                               | Entrega fondos y abre la liquidación                                              |
| Administrador       | `persona.es_admin = true`                                | Usuarios, departamentos, presupuestos, catálogos y parámetros                     |
| Pendiente           | Cuenta sin departamento                                  | Solo ve la pantalla "pendiente de alta"                                           |

Los responsables de Control de Gestión y Tesorería son además Responsables de Área de su departamento.

Tesorería no participa en las liquidaciones: la interfaz solo se las muestra a su responsable cuando tiene a quién aprobar (decisión 0020).

## 2. Solicitud de provisión de fondos

Códigos: 0 En edición (pendiente de aprobación), 1 Aprobada, 2 Entregada, 3 Observada, 4 Rechazada, 5 Autorizada, 6 Anulada.

| Desde   | Hacia | Actor                                        | Condición                                                      |
| ------- | ----- | -------------------------------------------- | -------------------------------------------------------------- |
| (nueva) | 0     | Usuario General                              | Importe entero positivo, línea elegida, días ≤ máximo          |
| 0, 3    | 1     | Responsable del departamento del solicitante |                                                                |
| 0, 3    | 3     | Responsable                                  | Observación obligatoria (3→3 permitido)                        |
| 0, 3    | 4     | Responsable                                  | Final. Solo el responsable puede rechazar                      |
| 3       | 0     | Solicitante                                  | Al editar y guardar                                            |
| 0, 3    | 6     | Solicitante                                  | Anulación, final                                               |
| 1       | 5     | Control de Gestión                           | Comprobación de saldo (abajo)                                  |
| 5       | 2     | Tesorería                                    | Crea la liquidación en estado 0 en la misma transacción. Final |

**Presupuesto (opción B, sin reserva).** No se descuenta nada al registrar. Al autorizar:
`SUMA(imp_desglose_presupuestario + imp_ampliacion - imp_utilizado) >= importe`
sobre las líneas del departamento del solicitante, año en curso, con `departamento_presupuesto` activo (0).
Implementarlo en una única función (`BudgetAvailabilityPolicy`).

> Decisión 0001: se suman todas las líneas activas (no solo la elegida) y un saldo igual autoriza. La línea elegida se guarda como dato informativo y valor por defecto al imputar.

Consecuencias aceptadas de no reservar: varias solicitudes autorizadas pueden superar en conjunto el saldo.
Si no hay saldo, la solicitud permanece en 1 y se muestra el motivo; se resuelve con una ampliación (`imp_ampliacion`).

## 3. Liquidación

Códigos: 0 En edición, 1 Aprobada, 2 Autorizada, 3 Observada, 4 Rechazada, 5 Pendiente de aprobación, 6 Enviada a Control de Gestión.

| Desde              | Hacia              | Actor              | Condición                           |
| ------------------ | ------------------ | ------------------ | ----------------------------------- |
| 0, 3 (origen AREA) | 5                  | Solicitante        | Al menos un documento y diferencia dentro del límite (§4) |
| 3 (origen AREA)    | 0                  | Solicitante        | Al editar                           |
| 5                  | 1                  | Responsable        | Registra fecha, hora y aprobador    |
| 5                  | 3 (origen AREA)    | Responsable        | Observación obligatoria             |
| 5                  | 4                  | Responsable        | Final                               |
| 1                  | 0                  | Responsable        | Reversión                           |
| 1                  | 6                  | Responsable        | Envío                               |
| 6                  | 3 (origen CONTROL) | Control de Gestión | Observación obligatoria             |
| 3 (origen CONTROL) | 6                  | Responsable        | Corrige las observaciones y reenvía |
| 3 (origen CONTROL) | 0                  | Responsable        | Devuelve al solicitante             |
| 6                  | 2                  | Control de Gestión | Cumple las reglas de cierre. Final  |
| 6                  | 4                  | Control de Gestión | Final                               |

- El solicitante solo añade o elimina documentos en estado 0 o 3 (origen AREA).
- Los documentos rechazados (detalle = 1) no se eliminan ni vuelven a 0.
- Al rechazarse una liquidación (5→4 o 6→4) se crea en la misma transacción otra en estado 0 a nombre del solicitante; solo una no rechazada por solicitud. La solicitud sigue en 2.
- Un documento solo lo rechaza Control de Gestión con la liquidación en 6 (decisión 0003).

> Decisión 0004: la nueva liquidación es automática, no la crea el solicitante.

## 4. Cierre de la liquidación

Solo cuentan los documentos activos (0).

- `gastos` = suma de documentos con `es_devolucion = false`
- `devoluciones` = suma de documentos con `es_devolucion = true`
- `diferencia = gastos + devoluciones - importe_solicitud`

| Diferencia        | Resultado             |
| ----------------- | --------------------- |
| 0                 | Cuadra                |
| entre -límite y 0 | Descuento por nómina  |
| entre 0 y +límite | Reembolso             |
| fuera de ±límite  | No se puede autorizar |

Límite por defecto: **0 €** (inclusive): los documentos deben cuadrar exactamente con el importe solicitado (decisión 0017). Se comprueba al enviar (0/3→5) y al autorizar. El Administrador puede ampliarlo con el parámetro `limite_diferencia`; solo entonces hay descuentos y reembolsos. Al autorizar, en una transacción:

1. Control de Gestión asigna año, departamento del solicitante, desglose y línea a cada gasto activo.
2. Cada línea debe tener saldo suficiente para sus cargos (saldo igual es válido). Las devoluciones no consumen presupuesto.
3. Se incrementa `imp_utilizado` bloqueando las filas afectadas.
4. Se generan los asientos y el reembolso o descuento.

Importes en `Decimal(12,2)`; nunca `number` en coma flotante.

## 5. Modelo de datos

Modelos Prisma en inglés, mapeados con `@@map` / `@map` a los nombres en español.

| Tabla                                | Campos de la especificación                                                                                                   | Campos añadidos                                                                                                                                        |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| persona                              | id_usuario (PK), tdi_persona, ndi_persona, nom_persona, ap1_persona, ap2_persona, id_departamento, email_persona, est_persona | auth_user_id, es_admin, fechas de auditoría                                                                                                            |
| departamento                         | id_departamento, nom_departamento, id_persona                                                                                 |                                                                                                                                                        |
| desglose_presupuestario              | id, nom_desglose_presupuesto                                                                                                  |                                                                                                                                                        |
| lineas_presupuestarias               | id_desglose, id_linea, nom_linea                                                                                              |                                                                                                                                                        |
| departamento_presupuesto             | num_periodo, id_departamento, id_desglose, est                                                                                |                                                                                                                                                        |
| departamento_lineas_presupuestaria   | num_periodo, id_departamento, id_desglose, id_linea, imp_desglose, imp_ampliacion, imp_utilizado                              |                                                                                                                                                        |
| tipo_documento                       | id, nom, flg_iva                                                                                                              | es_devolucion                                                                                                                                          |
| tipo_gasto                           |                                                                                                                               | id, nombre, cuenta_contable, descripcion_defecto, activo                                                                                               |
| solicitud_provision_fondos           | id, nom, des, fecha, est                                                                                                      | importe, solicitante, línea elegida, fecha_necesidad, dias_gasto, fecha_max_gasto, fecha_max_liquidacion, aprobador, autorizador, pagador y sus fechas |
| liquidacion_provision_fondos         | id, id_solicitud, fecha, est                                                                                                  | creador, aprobador, autorizador, fechas, origen_observacion                                                                                            |
| liquidacion_provision_fondos_detalle | todos los de la especificación                                                                                                | id_tipo_gasto, descripcion, ruta_justificante, num_documento (obligatorio, hasta 30 caracteres, decisión 0017)                                          |
| observacion                          |                                                                                                                               | entidad, autor, texto, respuesta, fecha                                                                                                                |
| historial_estado                     |                                                                                                                               | entidad, estado_anterior, estado_nuevo, actor, fecha                                                                                                   |
| asiento_contable                     |                                                                                                                               | liquidación, cuenta, debe, haber, fecha                                                                                                                |
| ajuste_liquidacion                   |                                                                                                                               | liquidación, tipo (REEMBOLSO/DESCUENTO), importe                                                                                                       |
| parametro                            |                                                                                                                               | max_dias_gasto=30, dias_extra_liquidacion=10, limite_diferencia=0, cuentas contables de anticipo, de personal y de tesorería (`cuenta_tesoreria`)                                       |

Notas:

- No existe `clave_persona`: la contraseña con hash la guarda Supabase Auth.
- `email_persona` es único entre personas activas. No hay reingreso: quien vuelve se reactiva con su mismo registro (decisión 0022). Cada persona recupera su contraseña con un enlace por correo; nadie más la conoce (decisión 0023).
- Los datos de identidad son opcionales hasta que el Administrador completa el alta.
- `flg_iva = false` significa que el documento nunca lleva IVA (`iva_documento = 0`). Con `true`, el total incluye el IVA, que el usuario introduce (0 ≤ IVA ≤ total). Presupuesto, diferencia y asientos usan el total (decisión 0005).

## 6. Datos semilla

- Departamentos: TESORERIA, CONTROL DE GESTION, COMERCIAL (creados sin responsable y asignado después).
- Personas: responsable de cada departamento, dos Usuarios Generales en COMERCIAL y un Administrador en CONTROL DE GESTION.
- Tipos de documento: 1 Factura (IVA sí), 2 Boleta (IVA no), 3 Ingreso de dinero (IVA no, devolución).
- Tipos de gasto, desgloses, líneas y presupuesto del año en curso.

## 7. Otras reglas

- Justificantes: PDF, JPG o PNG, máximo 5 MB, en un bucket privado de Supabase Storage.
- `fecha_max_gasto` = fecha de entrega + días de gasto; `fecha_max_liquidacion` = `fecha_max_gasto` + días extra, calculadas al entregar. Una liquidación en 0 o 3 (origen AREA) pasada esa fecha se marca como vencida; no se bloquea (decisión 0007).
- El solicitante edita su solicitud en 0 y en 3 (decisión 0008). Crear una solicitud en un departamento sin responsable da 422 (decisión 0009).
- El justificante es opcional por documento (decisión 0006). Cómo se suben, guardan y descargan: decisión 0014.
- Un documento fechado antes de la entrega o después de `fecha_max_gasto` se marca como fuera de plazo, sin bloquearlo (decisión 0015).
- Orden de las comprobaciones del cierre, cuadro de mando, consultas y catálogos: decisión 0016.
- Asientos al autorizar (decisión 0002): Haber anticipo = importe de la solicitud; Debe cuenta del tipo de gasto por cada gasto; Debe tesorería por cada devolución; la diferencia contra la cuenta de personal (Haber si reembolso, Debe si descuento).
- Un usuario puede tener varios anticipos abiertos.
- Consultas y cuadro de mando: totales por estado, departamento y línea (el cuadro de mando no muestra reembolsos ni descuentos, decisión 0021); cada rol ve solo su ámbito (decisión 0010): Usuario General lo suyo; Responsable su departamento (liquidaciones desde 5); Control de Gestión solicitudes en 1, 5 y 2 y liquidaciones que llegaron a Control; Tesorería solicitudes en 5 y 2; Administrador todo.
- Sin notificaciones por correo de la aplicación.
