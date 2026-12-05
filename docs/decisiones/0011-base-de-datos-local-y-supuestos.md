# 0011. Base de datos local y supuestos menores

## Contexto
Las pruebas de integración necesitan PostgreSQL real.

## Decisión
Postgres 17 en contenedor (compose.yaml); en CI, servicio de GitHub Actions; E2E contra el proyecto Supabase de pruebas. Supuestos S1–S9 de docs/plan-implementacion.md: persona inactiva sin acceso, vinculación por email en el primer acceso, aprobador resuelto al actuar, zona horaria Europe/Madrid, dinero como string decimal, imputación en el cuerpo de authorize y asientos solo al autorizar.

## Consecuencias
Se revisan si alguno resulta incorrecto durante el desarrollo.
