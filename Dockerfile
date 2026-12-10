# API image for Render. The API runs on Bun because @provision/shared is published as TypeScript.
FROM docker.io/oven/bun:1.4.0-slim AS base
WORKDIR /app
COPY package.json bun.lock .bun-version ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY e2e/package.json e2e/package.json

# Compiles the API with every dependency installed.
FROM base AS build
RUN bun install --frozen-lockfile
# The client is generated before the sources are copied so code changes reuse this layer.
# Prisma reads the tsconfig files to decide how the generated files import each other.
COPY tsconfig.base.json ./
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN cd apps/api && DATABASE_URL=postgresql://build:build@localhost:5432/build bunx prisma generate
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN bun run build:api

# Runtime: production dependencies, the compiled API and what migrations need.
FROM base
ENV NODE_ENV=production
RUN bun install --frozen-lockfile --production --filter @provision/api \
  && rm -rf /root/.bun/install/cache
COPY packages/shared/src packages/shared/src
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER bun
EXPOSE 3000
CMD ["sh", "-c", "bunx prisma migrate deploy && exec bun dist/main.js"]
