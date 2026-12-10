# 0018. E2E con un sustituto local de Supabase

## Contexto

El plan preveía las pruebas E2E contra un segundo proyecto Supabase de pruebas (decisión 0011). El proyecto no se llegó a configurar (`.env.test` vacío) y la entrega es el 11 de diciembre.

## Decisión

Las E2E usan un servidor propio (`e2e/fake-supabase.ts`) que imita lo que la aplicación llama de Supabase: Auth (contraseña, registro, usuarios admin, JWKS) y Storage privado con enlaces firmados. La base de datos es una local y desechable (`provision_fondos_e2e`), recreada en cada ejecución con las migraciones y la semilla real. API y web arrancan en puertos propios con variables explícitas y nunca reutilizan un servidor ya abierto. Sustituye a la parte de E2E de la decisión 0011.

## Consecuencias

- No hacen falta cuentas ni secretos: la suite corre igual en local y en CI, y no puede tocar producción.
- La API verifica los tokens por JWKS como en producción, pero **no se prueba Supabase real**: correo de confirmación, límites, permisos del bucket y OAuth se comprueban a mano.
- Si la aplicación usa un endpoint nuevo de Supabase, hay que añadirlo al sustituto.
