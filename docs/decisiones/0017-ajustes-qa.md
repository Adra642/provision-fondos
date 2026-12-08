# 0017. Ajustes tras las pruebas de QA

## Contexto
La revisión de QA pidió correcciones de permisos, acceso, liquidaciones, presupuestos, consultas y entorno. Varias cambian reglas de `docs/dominio.md` o decisiones anteriores.

## Decisión
- **El Administrador no crea solicitudes.** Una persona administradora no recibe el rol Usuario General. Sustituye el supuesto S5 del plan de implementación.
- **Semilla.** Nombres de persona realistas, un segundo Usuario General (`usuario2@fondos.test`) para probar el aislamiento entre iguales, y `SEED_PASSWORD` se aplica también a las cuentas ya existentes.

## Consecuencias
- El Administrador sigue viendo todo (decisión 0010), pero no puede solicitar fondos para sí.
