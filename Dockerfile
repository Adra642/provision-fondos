# API image for Render. The API runs on Bun because @provision/shared is published as TypeScript.
FROM docker.io/oven/bun:1.4
WORKDIR /app
COPY package.json bun.lock .bun-version ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY e2e/package.json e2e/package.json
RUN bun install --frozen-lockfile
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build bun run db:generate && bun run build:api
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "bun run db:migrate && bun run --cwd apps/api start"]
