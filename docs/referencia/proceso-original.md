# Sistema de “Provisión de Fondos” – “Anticipo de Gastos”

## 1. Módulos Funcionales

### 1.1 Módulo de Usuarios
**Perfiles:**
* **Responsable de Pagaduría:** Quien verifica la “Provisión de Fondos – Anticipo de Gastos”.
* **Responsable de Gestión Presupuestal:** Quien realiza el control de presupuesto del área solicitante para autorizar la “Provisión de Fondos – Anticipo de Gasto”.
* **Responsable de Área Usuaria:** Quien dirige un área/departamento y autoriza la solicitud de “Provisión de Fondos – Anticipo de Gasto” realizada por un subordinado suyo. Además, también recibe la “Liquidación de Gastos” que ha registrado el subordinado solicitante, para realizar su aprobación y enviarlo a “Gestión Presupuestal” para su autorización y contabilización definitiva.
* **Usuario General:** Quien realiza una solicitud de “Provisión de Fondos - Anticipo de Gasto” y realiza el registro de los justificantes del uso de los fondos para, finalmente, realizar el envío de la “Liquidación de Gastos” para que sea aprobado por el Responsable del Área Usuaria.

---

### 1.2 Módulo de Solicitud de “Provisión de Fondos – Anticipo de Gasto”

#### Generación de Solicitud
* La puede realizar un **Usuario General** o **Responsable de Área** (en caso de que lo realice un responsable de área, debe indicar qué Usuario Responsable estará a cargo de la solicitud). 
* Si la solicitud la realiza un Responsable de área, se asigna al Usuario General como *aprobado*; en caso contrario, necesita aprobación del Responsable de Área.
* Se elige la partida presupuestal sobre la cual será afectada.
* Se indica el **importe** (Monto: Número entero positivo) para la solicitud. *(Regla de negocio: valida que el monto no supere el monto disponible de la partida presupuestal. Una vez realizada la solicitud, la Partida Presupuestal asociada queda descontada por el monto solicitado, salvo que se anule la solicitud).*
* Se indica el concepto o descripción asociada.
* Se indica una descripción o explicación más detallada para la solicitud.
* Se indica fecha en la que se necesita la asignación de fondos.
* Se indica cantidad de días para realizar los gastos *(existe un máximo de días válidos para realizar el uso de los fondos)*.
* Se asigna fecha máxima para realizar la Liquidación de Gastos *(cantidad de días adicionales a la fecha máxima de uso de los fondos, valor asignado por regla de negocio)*.
* Se solicita aprobación de la Solicitud.

#### Aprobación de Solicitud
* La puede realizar el **Responsable de Área Usuaria**, quien verá en su bandeja las Solicitudes pendientes de aprobación.

#### Observación de Solicitud
* La puede realizar el **Responsable de Área Usuaria**, quien verá en su bandeja las Solicitudes pendientes de aprobación.
* Una vez observada, devuelve el control al Usuario responsable para que responda/justifique observaciones y vuelva a solicitar aprobación, o en caso contrario, anule la solicitud.

---

### 1.3 Módulo de Liquidación de Gasto

#### Acciones del Usuario General
* Realiza la búsqueda de la “Solicitud de Provisión de Fondos – Anticipo de Gastos”.
* Realiza anulación de solicitud, si la solicitud aún no ha sido aprobada o tiene aprobación revertida.
* Genera una **Liquidación de Gastos**, la cual queda asociada a una Solicitud de “Provisión de Fondos – Anticipo de Gastos”:
  * Registra fecha de creación (hora).
  * Usuario creador.
* Realiza registro de gastos realizados:
  * Ingresa fecha de gasto.
  * Elige tipo de documento sustento de gasto *(el tipo de documento existe previamente y tiene una configuración que indica si el documento es gasto o devolución de dinero)*.
  * Ingresa monto (importe) de gasto *(número positivo de hasta 2 decimales)*.
  * Elige rubro (tipo) de gasto realizado *(existe una lista de tipos previamente registrada y con mantenimiento para definir los tipos de gasto y su partida contable afectada)*.
  * Ingresa descripción/explicación del gasto específico *(ciertos tipos de gasto tienen descripción/explicación por defecto)*.
  * Ingreso/escaneo del documento sustento del gasto.
* Solicitud de Aprobación de “Liquidación de Gastos”.

#### Acciones del Responsable de Área Usuaria
* **Bandeja de Liquidaciones de Gastos:** Aquí aparecerán todas aquellas Solicitudes sobre las cuales se haya solicitado aprobación o se encuentren ya aprobadas.
* Si se encuentra en estado de **Solicitud de aprobación**, se puede:
  * **Aprobar:** Se registra fecha, hora y usuario aprobador.
  * **Observarla:** Se registran observaciones a la liquidación, para que el Usuario Responsable subsane y vuelva a solicitar aprobación.
* Si se encuentran en estado **Aprobada (Observada)**, y aún no está autorizada, se puede:
  * **Realizar reversión de aprobación:** Devuelve el control al Usuario Responsable para actualizar la Liquidación de Gastos y volver a solicitar aprobación.
  * **Realizar envío para Autorización:** Deriva el control al “Responsable de Gestión Presupuestal” para su autorización.

#### Acciones del Responsable de Gestión Presupuestal
* **Bandeja de Liquidaciones de Gasto enviadas para autorización**, donde se puede:
  * **Observar la Liquidación:**
    * Registrar las observaciones realizadas a los sustentos del gasto.
    * Devolver el control al Responsable de Área Usuaria, para que realice los descargos o regularizaciones necesarias.
  * **Autorizar la Liquidación:**
    * Se valida cada gasto realizado como sustento de la liquidación.
    * Si existen diferencias de gasto (exceso o defecto), se autorizan los descuentos por nómina o reembolsos de gastos al responsable *(regla de negocio sobre diferencia máxima de reembolso/descuento)*.
    * Se realizan las contabilizaciones de la Liquidación de Gastos, cerrando el ciclo del proceso.

---

### 1.4 Módulo de Consultas
Se deben incluir las consultas mínimas que permitan tener el control de: *ejecutado, en curso, observado, anulado*, así como sobre los *gastos excedidos (reembolsos)* y *descuentos por nómina realizados*:
* Solicitudes de Gastos.
* Liquidaciones de Gastos.
* Cuadro de mando (general).

---

## 2. Definición de Entidades y Atributos Principales (Base de Datos)

### 2.1 Usuarios y Departamentos

#### `PERSONA`
* `id_usuario`: Identificador de usuario (entero, auto incremental, inicia en 1).
* `tdi_persona`: Tipo de documento de identidad (`1` -> DNI, `2` -> NIE, `3` -> Pasaporte).
* `ndi_persona`: Número de documento de identidad (alfanumérico).
* `nom_persona`: Nombre de la persona.
* `ap1_persona`: Primer apellido de la persona.
* `ap2_persona`: Segundo apellido de la persona.
* `id_departamento`: Identificador del `DEPARTAMENTO` al que pertenece la persona.
* `email_persona`: Correo electrónico de la persona.
* `clave_persona`: Contraseña de acceso de la persona (valor hash).
* `est_persona`: Flag de estado de la persona (`0` -> Activo, `1` -> Inactivo).

> **Reglas y/o restricciones:**
> * Las personas acceden al sistema con `email_persona` como usuario y clave.
> * El identificador único de una persona es el `id_persona` *(nota: referenciado como `id_usuario` en la definición de atributos)*.
> * Si hay reingresos, la persona tendría un nuevo ID y sus demás datos no necesariamente se modificarían.

#### `DEPARTAMENTO`
* `id_departamento`: Identificador de departamento (entero, auto incremental, inicia en 1).
* `nom_departamento`: Nombre del departamento.
* `id_persona`: Identificador de la persona responsable del departamento (debe existir previamente en `PERSONA` o estar vacío).

> **Reglas y/o restricciones:**
> * Los departamentos se crean inicialmente sin dato en `id_persona`.

#### Registros Indispensables (Datos Semilla)
1. **En `DEPARTAMENTO`:** Deben existir al menos 3 registros con `nom_departamento`:
   * `TESORERIA`
   * `CONTROL DE GESTION`
   * `COMERCIAL`
2. **En `PERSONA`:** Deben existir mínimo 4 registros:
   * Tres personas deben tener un `id_departamento` correspondiente a cada uno de los tres departamentos existentes.
   * Una cuarta persona debe tener el `id_departamento` que corresponda al departamento `COMERCIAL`.
3. **Condición Extraordinaria en `DEPARTAMENTO`:**
   * Cada departamento debe tener asignado un `id_persona` que corresponda a una `PERSONA` cuyo `id_departamento` coincida con el departamento que dirige.

---

### 2.2 Solicitud y Liquidación de Provisión de Fondos

#### `DESGLOSE_PRESUPUESTARIO`
* `id_desglose_presupuestario`: ID del desglose del presupuesto.
* `nom_desglose_presupuesto`: Descripción de cada desglose presupuestario.

#### `LINEAS_PRESUPUESTARIAS`
* `id_desglose_presupuestario`
* `id_linea_presupuestaria`
* `nom_linea_presupuestaria`

#### `DEPARTAMENTO_PRESUPUESTO`
* `num_periodo`: Año al que corresponde el presupuesto.
* `id_departamento`
* `id_desglose_presupuestario`
* `est_departamento_presupuesto`: Estado (`0` -> Activo, `1` -> Cerrado).

#### `DEPARTAMENTO_LINEAS_PRESUPUESTARIA`
* `num_periodo`: Año al que corresponde el presupuesto.
* `id_departamento`
* `id_desglose_presupuestario`
* `id_linea_presupuestaria`
* `imp_desglose_presupuestario`: Importe (euros con 2 decimales) del desglose presupuestario.
* `imp_ampliacion`: Importe (euros con 2 decimales) adicional asignado para el desglose presupuestario.
* `imp_utilizado`: Importe utilizado.

#### `TIPO_DOCUMENTO`
* `id_tipo_documento`: Identificador (`1` -> Factura, `2` -> Boleta, `3` -> Ingreso de dinero).
* `nom_tipo_documento`: Descripción del tipo de documento.
* `flg_iva`: Indica si definitivamente no tiene IVA (no es opcional).

#### `SOLICITUD_PROVISION_FONDOS`
* `id_solicitud_provision_fondos`: Identificador de la solicitud.
* `nom_solicitud_provision_fondos`: Título o resumen para lo que se requieren los fondos.
* `des_solicitud_provision_fondos`: Descripción o explicación más detallada.
* `fecha_solicitud_provision`: Fecha de la solicitud.
* `est_solicitud_provision_fondos`: Estado (`0` -> En edición, `1` -> Aprobada, `2` -> Entregado, `3` -> Observada, `4` -> Rechazada).

> **Reglas y/o restricciones (`est_solicitud_provision_fondos`):**
> * Inicia en valor `0`, luego puede pasar a `1`, `3` y `4` directamente.
> * De valor `2` o `4` ya no puede actualizarse a ningún otro valor.
> * De valor `3` puede actualizarse a valor `0`, `1`, `3`, `4`.
> * De valor `1` solo puede actualizarse a valor `2` o `4`.

> **Flujo de Proceso:**
> * **Registro de Solicitud:** La `PERSONA` que registra pertenece al departamento `COMERCIAL` y no es responsable de departamento. Inicia en estado `0`.
> * **Aprobación de Solicitud:** El responsable del departamento `COMERCIAL` ve todas las solicitudes en estado `0` y puede cambiar su estado de forma exclusiva y excluyente a:
>   * *Observada (`3`):* Puede ser editada por el usuario que la registró, devolviéndola al estado `0`.
>   * *Aprobada (`1`):* Ya no puede ser editada por el creador ni por el aprobador. Continúa el flujo.
>   * *Rechazada (`4`):* Cierra el flujo de proceso, no se puede editar más.

#### `LIQUIDACION_PROVISION_FONDOS`
* `id_liquidacion_provision_fondos`: Identificador de la liquidación.
* `id_solicitud_provision_fondos`: Identificador de la solicitud relacionada.
* `fecha_liquidacion_provision_fondos`: Fecha de la liquidación.
* `est_liquidacion_provision_fondos`: Estado (`0` -> En edición, `1` -> Autorizada, `2` -> Aprobada, `3` -> Observada, `4` -> Rechazada).

> **Reglas y/o restricciones (`est_liquidacion_provision_fondos`):**
> * Inicia en valor `0`, luego puede pasar a `1`, `3` y `4` directamente.
> * De valor `3` puede pasar a valor `0`, `1`, `4`.
> * De valor `1` puede pasar a valor `2`, `4`.
> * De valor `2` y `4` ya no puede actualizarse a ningún otro valor.

> **Flujo de Proceso:**
> * **Autorización de Solicitud:** El responsable de `CONTROL DE GESTION` visualiza solicitudes en estado *Aprobada*. Verifica que $\sum (\text{imp\_desglose\_presupuestario} + \text{imp\_ampliacion} - \text{imp\_utilizado})$ de `DEPARTAMENTO_LINEAS_PRESUPUESTARIA` (con `DEPARTAMENTO_PRESUPUESTO` en estado `0`) sea mayor al importe de la solicitud. Luego pasa la solicitud a estado *Autorizada*.
> * **Registro de Liquidación:** El responsable de `TESORERIA` visualiza solicitudes *Autorizadas*, cambia el estado de la solicitud a *Entregada* y crea un registro en `LIQUIDACION_PROVISION_FONDOS` en estado `0` vinculado a la solicitud.

#### `LIQUIDACION_PROVISION_FONDOS_DETALLE`
* `id_liquidacion_provision_fondos`
* `id_liquidacion_provision_fondos_detalle`: Entero secuencial por cada liquidación, auto incremental (inicia en 1).
* `id_tipo_documento`
* `fecha_documento`
* `importe_total_documento`
* `iva_documento`
* `num_periodo`: Año al que corresponde el presupuesto.
* `id_departamento`
* `id_desglose_presupuestario`
* `id_linea_presupuestaria`
* `est_liquidacion_provision_fondos_detalle`: Estado (`0` -> Activo, `1` -> Rechazado).

> **Reglas y/o restricciones:**
> * Los atributos `num_periodo`, `id_departamento`, `id_desglose_presupuestario` y `id_linea_presupuestaria` se asignan al momento de la autorización de Control de Presupuesto, indicando dónde afecta este gasto.
> * `est_liquidacion_provision_fondos_detalle` inicia en `0`; una vez actualizado a `1` no puede volver a `0`.

> **Flujo de Proceso:**
> * **Registro de Detalle:** La `PERSONA` visualiza sus liquidaciones en estado `0` y `3`, pudiendo registrar o eliminar documentos (no se pueden eliminar documentos en estado *Rechazado*).
> * **Aprobación (Área Usuaria):** El responsable de `COMERCIAL` visualiza liquidaciones en estado `0` y `3`, revisa el detalle y actualiza el estado a:
>   * *Aprobada:* Continúa el flujo.
>   * *Rechazada:* Cierra el flujo y permite crear otra liquidación.
>   * *Observada:* Permite al usuario retomar el registro de detalle.
> * **Aprobación/Autorización Final (Control de Gestión):** El responsable de `CONTROL DE GESTION` visualiza liquidaciones en estado *Aprobada*, accede al detalle, asigna las partidas presupuestarias correspondientes al departamento del solicitante y puede rechazar líneas individuales (excluyéndolas del cálculo). Finalmente aprueba la liquidación solo si $\sum \text{importe\_total\_documento} \ge \text{importe de la Solicitud}$ (sujeto a un parámetro del sistema que define el límite máximo de exceso, p. ej., 100 euros).