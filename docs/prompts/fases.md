# Prompts por fase para Claude Code

Una sesión por fase. Empieza cada una en modo plan, revisa el plan y después ejecuta. Haz commit al terminar.

## Fase 0: base del proyecto

> Lee CLAUDE.md, docs/plan.md y docs/dominio.md. Prepara el monorepo con Bun workspaces (apps/web, apps/api, packages/shared, e2e): Vite + Tailwind, NestJS, Biome, tsconfig estricto, Vitest en ambos lados, Playwright, Lefthook, GitHub Actions, .env.example y .bun-version. Añade una prueba mínima por paquete y comprueba que el skill verify pasa. No implementes lógica de negocio.

## Fase 1: datos

> Implementa schema.prisma según docs/dominio.md sección 5, con nombres en inglés mapeados a español, migración inicial que active RLS sin políticas, y seed.ts de la sección 6 (usuarios de Auth confirmados, contraseña tomada de una variable de entorno). Documenta el modelo con un diagrama Mermaid en docs/.

## Fase 2: acceso y despliegue

> Implementa registro e inicio de sesión (email, Google, GitHub) en la web con Supabase Auth, verificación de JWT en NestJS, GET /me, guards de rol y ámbito, router propio con guards y pantalla de pendiente de alta. Pruebas de permisos. Después prepara la configuración de Vercel y Render y dame los pasos manuales.

## Fase 3: solicitudes

> Usa los skills workflow-transition, api-module y spa-view. Implementa las solicitudes completas según docs/dominio.md sección 2, primero la tabla de transiciones con sus pruebas, luego API, pantallas y bandejas. Añade la administración mínima de usuarios, departamentos y presupuestos.

## Fase 4: liquidaciones

> Implementa las liquidaciones según docs/dominio.md sección 3: documentos, subida de justificantes, envío, aprobación, observación con origen, reversión, envío a Control de Gestión, devolución y rechazo. Pruebas de cada transición válida e inválida.

## Fase 5: cierre y consultas

> Implementa la autorización final según docs/dominio.md sección 4 en una sola transacción, con Strategy para el ajuste, pruebas de los límites exactos (-100, -100.01, 0, 100, 100.01) y de concurrencia sobre una línea. Añade consultas, cuadro de mando y administración de catálogos y parámetros.

## Fase 6: cierre del proyecto

> Usa el skill testing para completar las pruebas E2E de docs/plan.md sección 6. Completa JSDoc, Swagger, TypeDoc y el README en español. Revisa permisos y secretos. No añadas funcionalidades.
