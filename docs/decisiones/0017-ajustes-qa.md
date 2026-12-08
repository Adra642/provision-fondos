# 0017. Ajustes tras las pruebas de QA

## Contexto
La revisión de QA pidió correcciones de permisos, acceso, liquidaciones, presupuestos, consultas y entorno. Varias cambian reglas de `docs/dominio.md` o decisiones anteriores.

## Decisión
- **El Administrador no crea solicitudes.** Una persona administradora no recibe el rol Usuario General. Sustituye el supuesto S5 del plan de implementación.
- **Semilla.** Nombres de persona realistas, un segundo Usuario General (`usuario2@fondos.test`) para probar el aislamiento entre iguales, y `SEED_PASSWORD` se aplica también a las cuentas ya existentes.
- **Número de documento.** Cada documento de una liquidación lleva `num_documento`, obligatorio (hasta 30 caracteres). Las filas anteriores eran de prueba y recibieron uno generado (`DOC-<liquidación>-<línea>`).
- **Importe exacto.** `limite_diferencia` pasa de 100 a 0 y se comprueba también al enviar a aprobación (0/3→5), no solo al autorizar. Sustituye el valor por defecto de la decisión 0016. Las estrategias de descuento y reembolso se mantienen para cuando se amplíe el límite.
- **Importe en el listado.** La lista de liquidaciones muestra el importe solicitado.
- **Presupuestos bajo demanda.** `GET /budgets` exige año y departamento; la pantalla no carga nada hasta pulsar el botón.
- **Consultas sin rechazados.** Los resúmenes por departamento y por partida no incluyen solicitudes ni liquidaciones rechazadas. El total, el resumen por estado y la tarjeta de rechazadas no cambian.
- **Reinicio manual.** `db:reset-data` vacía todas las tablas y ejecuta la semilla. Exige `--confirm`, y `--allow-remote` si la base de datos no es local. No toca Supabase Auth.

## Consecuencias
- El Administrador sigue viendo todo (decisión 0010), pero no puede solicitar fondos para sí.
