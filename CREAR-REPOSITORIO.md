# Instrucciones para Claude Code: crear el repositorio y la estructura inicial

Copia este fichero en la raíz del proyecto, junto a `CLAUDE.md` y `docs/`, y pide a Claude Code:
**"Sigue CREAR-REPOSITORIO.md"**.

## Reglas

1. Lee antes `CLAUDE.md` y `docs/requisitos/`. No sobrescribas los ficheros que ya existen.
2. **Las decisiones de `07-preguntas-abiertas.md` siguen PENDIENTES.** No crees modelos Prisma,
   migraciones, datos iniciales, roles, estados ni reglas de negocio.
3. La estructura es **tentativa**: puede cambiar al aprobar el plan.
4. La configuración de abajo es un punto de partida. Contrástala con la documentación de las
   versiones instaladas, corrige lo necesario y anota cada cambio en un ADR.
5. No inventes secretos. No hagas `push` ni crees el repositorio remoto sin mi confirmación.

## Paso 1. Comprobar herramientas

`git --version`, `bun --version`, `node --version` (necesario para Prisma y Playwright) y
`gh --version` (opcional). Si falta alguna, avísame.

## Paso 2. Estructura

```
.
├── .claude/skills/
├── .github/workflows/
├── apps/
│   ├── api/
│   │   ├── prisma/migrations/
│   │   ├── src/
│   │   │   ├── common/{decorators,filters,guards,pipes}/
│   │   │   ├── config/
│   │   │   ├── prisma/
│   │   │   └── modules/{auth,users,departments,budgets,catalogs,requests,settlements,reports,health}/
│   │   └── test/
│   └── web/
│       ├── public/
│       ├── src/{api,auth,components,router,store,styles,utils,views}/
│       └── test/
├── packages/shared/src/{constants,schemas,types}/
├── e2e/{fixtures,pages,tests}/
└── docs/{requisitos,decisiones,proceso}/
```

Añade un fichero `.gitkeep` en **cada carpeta que quede vacía** (git no guarda carpetas vacías).
Elimínalo cuando la carpeta tenga contenido.

## Paso 3. Ficheros de configuración

### `package.json`

```json
{
  "name": "provision-fondos",
  "private": true,
  "type": "module",
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "bun run --filter '*' dev",
    "build": "bun run --filter '*' build",
    "test": "bun run --filter '*' test",
    "typecheck": "bun run --filter '*' typecheck",
    "lint": "biome check .",
    "format": "biome check --write .",
    "e2e": "playwright test",
    "docs": "typedoc",
    "prepare": "lefthook install"
  },
  "trustedDependencies": [
    "@biomejs/biome",
    "@prisma/engines",
    "@swc/core",
    "esbuild",
    "lefthook",
    "prisma"
  ]
}
```

Cada workspace (`@app/web`, `@app/api`, `@app/shared`) define `typecheck`; web y api definen además
`dev`, `build` y `test`.

### `.bun-version`

Escribe la versión devuelta por `bun --version`.

### `.gitignore`

```
node_modules/
dist/
coverage/
*.tsbuildinfo
.env
.env.*
!.env.example
apps/api/src/generated/
docs/api-reference/
test-results/
playwright-report/
blob-report/
e2e/.auth/
.vercel/
.DS_Store
*.log
```

### `.editorconfig`

```
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

### `.gitattributes`

```
* text=auto eol=lf
```

### `tsconfig.base.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true
  }
}
```

- `apps/web/tsconfig.json`: extiende la base; `module: ESNext`, `moduleResolution: Bundler`,
  `lib: ["ES2022","DOM","DOM.Iterable"]`, `noEmit: true`.
- `apps/api/tsconfig.json`: extiende la base; `experimentalDecorators: true`,
  `emitDecoratorMetadata: true`, `outDir: dist`; el formato de módulos según la versión de NestJS.
- `packages/shared/tsconfig.json`: extiende la base; sin dependencias de DOM ni de Node.

### `biome.json`

Genera el fichero con `bunx biome init` (así el `$schema` coincide con la versión) y añade:

```json
{
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "formatter": { "indentStyle": "space", "indentWidth": 2, "lineWidth": 100 },
  "linter": { "rules": { "suspicious": { "noExplicitAny": "error" } } },
  "javascript": {
    "parser": { "unsafeParameterDecoratorsEnabled": true },
    "formatter": { "quoteStyle": "single" }
  },
  "css": { "parser": { "tailwindDirectives": true } },
  "overrides": [
    {
      "includes": ["apps/api/**"],
      "linter": { "rules": { "style": { "useImportType": "off" } } }
    }
  ]
}
```

### `lefthook.yml`

```yaml
pre-commit:
  commands:
    biome:
      glob: "*.{ts,js,json,css}"
      run: bunx biome check --write {staged_files}
      stage_fixed: true
    typecheck:
      run: bun run typecheck
```

### `.github/workflows/ci.yml`

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version-file: .bun-version
      - run: bun install --frozen-lockfile
      - run: bun run --filter '@app/api' prisma:generate
      - run: bun run lint
      - run: bun run typecheck
      - run: bun run test
      - run: bun run build
```
El trabajo E2E se añadirá cuando exista el entorno de pruebas y sus secretos.

### `.env.example` en `apps/api`

```
PORT=3000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=
DIRECT_URL=
SUPABASE_URL=
SUPABASE_SECRET_KEY=
```
`DATABASE_URL` es la conexión con pooler; `DIRECT_URL`, la de migraciones.

### `.env.example` en `apps/web`

```
VITE_API_URL=http://localhost:3000
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```
Nunca pongas la clave secreta en el frontend.

### `apps/api/prisma/schema.prisma` (sin modelos)

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```
Si la API usa CommonJS, añade `moduleFormat = "cjs"` al generador.

### `apps/api/prisma.config.ts`

```ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
```
Añade el script `"prisma:generate": "prisma generate"` en `apps/api`.

### `apps/api/vitest.config.ts`

```ts
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite()],
  test: { environment: 'node', globals: true, passWithNoTests: true },
});
```

### `apps/web/vite.config.ts`

```ts
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss()],
  server: { port: 5173 },
});
```

### `apps/web/vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'happy-dom', passWithNoTests: true },
});
```

### `playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'html',
  use: { baseURL: 'http://localhost:5173', trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

### `typedoc.json`

```json
{
  "entryPointStrategy": "packages",
  "entryPoints": ["apps/web", "apps/api", "packages/shared"],
  "out": "docs/api-reference"
}
```
Configura en cada paquete sus puntos de entrada cuando haya código.

### `apps/web/vercel.json`

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### `render.yaml`

```yaml
services:
  - type: web
    name: provision-fondos-api
    runtime: node
    plan: free
    buildCommand: bun install --frozen-lockfile && bun run --filter '@app/api' prisma:generate && bun run --filter '@app/api' build
    startCommand: bun apps/api/dist/main.js
    healthCheckPath: /health
    envVars:
      - key: DATABASE_URL
        sync: false
      - key: DIRECT_URL
        sync: false
      - key: SUPABASE_URL
        sync: false
      - key: SUPABASE_SECRET_KEY
        sync: false
      - key: CORS_ORIGIN
        sync: false
```
Comprueba la ruta real del fichero compilado y que `packages/shared` se resuelve en ejecución.

### Otros ficheros

- `README.md` en español con las secciones de ENU-08 y "Pendiente" donde falte información.
- `.github/copilot-instructions.md`: remite a `CLAUDE.md` y resume idioma y reglas de código.
- `docs/decisiones/0001-stack.md`: contexto, decisión y consecuencias del stack.

## Paso 4. Dependencias y arranque mínimo

Instala con `bun add` (Prisma fijado en la versión 7: `prisma@^7`, `@prisma/client@^7`,
`@prisma/adapter-pg@^7`).

- Raíz: TypeScript, Biome, Lefthook, Playwright, TypeDoc.
- Web: Vite, Tailwind CSS y `@tailwindcss/vite`, `@supabase/supabase-js`, Zod, Vitest,
  `@testing-library/dom`, happy-dom.
- API: NestJS, `@nestjs/swagger`, Prisma, `@supabase/supabase-js`, Zod, dotenv, Vitest,
  `unplugin-swc`, `@swc/core`, Supertest.

Comprueba que las versiones son compatibles entre sí. Crea solo el código mínimo: la API responde
en `/health` y publica Swagger en `/docs`; la web muestra una página inicial en español. Una prueba
sencilla en cada una.

## Paso 5. Git

1. `git init -b main`
2. `bun install` (versiona el fichero `bun.lock`).
3. Ejecuta `bun run lint`, `bun run typecheck`, `bun run test` y `bun run build`. Corrige fallos.
4. Revisa `git status`: no debe haber `.env`, `node_modules` ni secretos.
5. Commit: `chore: scaffold monorepo structure and base configuration`
6. Pregúntame si creo el remoto en GitHub, y si será público o privado.

## Paso 6. Registrar e informar

Añade este prompt y su resultado a `docs/proceso/registro-prompts.md`. Resume qué se creó, qué se
cambió respecto a este documento, qué comandos fallaron y qué sigue pendiente.
