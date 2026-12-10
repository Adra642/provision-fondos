# 0024. Imagen más pequeña, CI más rápida y Render espera a la CI

## Contexto
La imagen de la API instalaba todas las dependencias del repositorio y se ejecutaba como `root` (1,15 GB). Render desplegaba cada commit de `main` sin esperar a las pruebas, aunque solo cambiara la web o la documentación.

## Decisión
- **Imagen:** construcción en etapas sobre `oven/bun:1.4.0-slim`. La imagen final solo lleva las dependencias de producción de la API, la API compilada, `packages/shared/src` y las migraciones, y se ejecuta con el usuario `bun`. `prisma` pasa a `dependencies` porque el arranque aplica `migrate deploy`.
- Los `tsconfig` se copian antes de `prisma generate`: sin ellos el cliente generado importa ficheros `.ts` que no existen en `dist`.
- La API cierra sus conexiones al recibir `SIGTERM`.
- **Render:** `autoDeployTrigger: checksPass` y `buildFilter` con las rutas que cambian la imagen.
- **CI:** cachés de Bun y Playwright, se cancela la ejecución anterior de un pull request, hay tiempos máximos y un job `docker` que construye la imagen, la arranca y llama a `/health`.
- **Compilación:** `nest build` no comprueba tipos ni compila las pruebas y la web solo ejecuta `vite build`. Los tipos los comprueba `bun run typecheck`.

## Consecuencias
- La imagen ocupa 578 MB.
- `bun run build` por sí solo ya no detecta errores de tipos: hay que ejecutar también `typecheck` (la CI lo hace y Render espera a que pase).
- La imagen no contiene el código fuente de la API, así que la semilla se ejecuta desde un equipo local, como hasta ahora.
- Un cambio fuera de las rutas del `buildFilter` no vuelve a desplegar la API; una ruta nueva que afecte a la imagen debe añadirse a `render.yaml`.
