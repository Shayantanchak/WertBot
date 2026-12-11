# syntax=docker/dockerfile:1.7
# Build from the REPO ROOT:  docker build -f infra/docker/api.Dockerfile -t wertbot-api .

ARG NODE_VERSION=22-alpine

# ── 1. Manifests only (cached until a package.json or the lockfile changes) ─────
FROM node:${NODE_VERSION} AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY libs/money/package.json libs/money/
COPY libs/contracts/package.json libs/contracts/
COPY apps/api/package.json apps/api/
COPY apps/signals/package.json apps/signals/
COPY apps/web/package.json apps/web/

# ── 2. Full deps + build ─────────────────────────────────────────────────────────
FROM manifests AS build
RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts --workspace=apps/api --workspace=libs/money --workspace=libs/contracts --include-workspace-root
COPY tsconfig.base.json ./
COPY libs libs
COPY apps/api apps/api
RUN npm run build -w libs/money && npm run build -w libs/contracts && npm run build -w apps/api

# ── 3. Production deps only ──────────────────────────────────────────────────────
FROM manifests AS prod-deps
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts --workspace=apps/api --workspace=libs/money --workspace=libs/contracts

# ── 4. Runtime ───────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS runtime
RUN apk add --no-cache tini
ENV NODE_ENV=production
WORKDIR /repo

COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/libs/money/package.json /repo/libs/money/
COPY --from=build --chown=node:node /repo/libs/money/dist /repo/libs/money/dist
COPY --from=build --chown=node:node /repo/libs/contracts/package.json /repo/libs/contracts/
COPY --from=build --chown=node:node /repo/libs/contracts/dist /repo/libs/contracts/dist
COPY --from=build --chown=node:node /repo/apps/api/package.json /repo/apps/api/
COPY --from=build --chown=node:node /repo/apps/api/dist /repo/apps/api/dist

USER node
WORKDIR /repo/apps/api
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION} PORT=3000
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
# Migrations run first (disable with RUN_MIGRATIONS_ON_START=false if your host has a pre-deploy step).
CMD ["sh", "-c", "if [ \"$RUN_MIGRATIONS_ON_START\" != \"false\" ]; then node dist/database/run-migrations.js; fi && exec node dist/main.js"]
