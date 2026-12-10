# Modelo de datos

Los modelos de Prisma están en inglés (`apps/api/prisma/schema.prisma`) y se mapean a los nombres en español de la especificación con `@@map` y `@map`. Las reglas de negocio están en `docs/dominio.md`.

## Diagrama

```mermaid
erDiagram
    persona ||--o| departamento : "dirige (id_persona)"
    departamento ||--o{ persona : "pertenece (id_departamento)"
    desglose_presupuestario ||--o{ lineas_presupuestarias : contiene
    departamento ||--o{ departamento_presupuesto : tiene
    desglose_presupuestario ||--o{ departamento_presupuesto : agrupa
    departamento_presupuesto ||--o{ departamento_lineas_presupuestaria : detalla
    lineas_presupuestarias ||--o{ departamento_lineas_presupuestaria : asigna
    persona ||--o{ solicitud_provision_fondos : solicita
    lineas_presupuestarias ||--o{ solicitud_provision_fondos : "linea elegida"
    solicitud_provision_fondos ||--o{ liquidacion_provision_fondos : liquida
    persona ||--o{ liquidacion_provision_fondos : crea
    liquidacion_provision_fondos ||--o{ liquidacion_provision_fondos_detalle : "documentos"
    tipo_documento ||--o{ liquidacion_provision_fondos_detalle : clasifica
    tipo_gasto ||--o{ liquidacion_provision_fondos_detalle : clasifica
    departamento_lineas_presupuestaria |o--o{ liquidacion_provision_fondos_detalle : "imputa al autorizar"
    liquidacion_provision_fondos ||--o{ asiento_contable : genera
    liquidacion_provision_fondos ||--o| ajuste_liquidacion : cierra

    persona {
        int id_usuario PK
        string email_persona
        int est_persona
        uuid auth_user_id
        bool es_admin
    }
    departamento {
        int id_departamento PK
        string nom_departamento
        int id_persona FK
    }
    departamento_lineas_presupuestaria {
        int num_periodo PK
        int id_departamento PK
        int id_desglose_presupuestario PK
        int id_linea_presupuestaria PK
        decimal imp_desglose_presupuestario
        decimal imp_ampliacion
        decimal imp_utilizado
    }
    solicitud_provision_fondos {
        int id_solicitud_provision_fondos PK
        decimal importe
        int est_solicitud_provision_fondos
        int id_solicitante FK
    }
    liquidacion_provision_fondos {
        int id_liquidacion_provision_fondos PK
        int id_solicitud_provision_fondos FK
        int est_liquidacion_provision_fondos
        string origen_observacion
    }
    liquidacion_provision_fondos_detalle {
        int id_liquidacion_provision_fondos PK
        int id_liquidacion_provision_fondos_detalle PK
        decimal importe_total_documento
        decimal iva_documento
        string num_documento
        int est_liquidacion_provision_fondos_detalle
    }
```

Tablas de apoyo sin relaciones fuertes: `observacion` y `historial_estado` (polimórficas por `entidad` e `id_entidad`, con `REQUEST` o `SETTLEMENT`) y `parametro` (clave y valor).

## Restricciones que Prisma no expresa

Están en `apps/api/prisma/migrations/*_init/migration.sql`, al final del archivo:

| Restricción | Motivo |
|---|---|
| RLS activado en todas las tablas, sin políticas | La clave pública de Supabase no puede leer ni escribir por la Data API |
| Índice único parcial de email entre personas activas | Quedan registros antiguos inactivos con el mismo email (decisión 0022) |
| Índice único parcial: una liquidación no rechazada por solicitud | Regla de dominio §3 |
| `CHECK` de importes, IVA ≤ total, estados válidos y origen de observación | Defensa en profundidad frente a errores de la API |

## Decisiones de modelado

- Dinero: `Decimal(12,2)`. La solicitud exige además importe entero (`CHECK`).
- Estados: columnas `SmallInt` con constantes en `packages/shared/src/enums`.
- La línea elegida en la solicitud es informativa (decisión 0001); la imputación real se guarda en el detalle al autorizar.
- `persona` no guarda contraseña: la gestiona Supabase Auth y se enlaza con `auth_user_id`.
