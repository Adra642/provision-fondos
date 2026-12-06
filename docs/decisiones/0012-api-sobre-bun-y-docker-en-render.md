# 0012. La API se ejecuta sobre Bun y se despliega con Docker en Render

## Contexto
`@provision/shared` se publica como TypeScript (`main: ./src/index.ts`) para que la web y la API compartan los esquemas sin paso de compilación. La API compilada con SWC y ejecutada con `node` falla con `ERR_UNSUPPORTED_DIR_IMPORT`. Bun carga TypeScript de los workspaces sin problema, pero no emite metadatos de decoradores, que NestJS necesita para la inyección de dependencias.

## Decisión
- La API se compila con `nest build` (SWC, con metadatos) y se ejecuta con `bun dist/main.js`. El script `dev` usa `nest start --watch --exec bun`.
- En Render se despliega con un `Dockerfile` (imagen `oven/bun`) y `render.yaml`, porque así la versión de Bun es la misma que en local y en CI. El contenedor aplica `prisma migrate deploy` antes de arrancar.
- Los tokens de Supabase se verifican con JWKS (`jose`), con la clave de firma asimétrica del proyecto. Los roles no se leen del token, solo la identidad.
- Un segundo Auth user con un email ya vinculado a otra persona recibe 409; nunca se enlaza ni se duplica.

## Consecuencias
- No hay paso de compilación para `shared`, pero el runtime de producción es Bun, no Node.
- Si se quisiera ejecutar con Node habría que compilar `shared` a JavaScript.
