# syntax=docker/dockerfile:1.7
# Build from the REPO ROOT:  docker build -f infra/docker/signals.Dockerfile -t wertbot-signals .

ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY libs/money/package.json libs/money/
COPY libs/contracts/package.json libs/contracts/
COPY apps/api/package.json apps/api/
COPY apps/signals/package.json apps/signals/
COPY apps/web/package.json apps/web/

FROM manifests AS build
RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts --workspace=apps/signals --workspace=libs/money --workspace=libs/contracts --include-workspace-root
COPY tsconfig.base.json ./
COPY libs libs
COPY apps/signals apps/signals
RUN npm run build -w libs/money && npm run build -w libs/contracts && npm run build -w apps/signals

FROM manifests AS prod-deps
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts --workspace=apps/signals --workspace=libs/money --workspace=libs/contracts

FROM node:${NODE_VERSION} AS runtime
RUN apk add --no-cache tini
ENV NODE_ENV=production
WORKDIR /repo

COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/libs/money/package.json /repo/libs/money/
COPY --from=build --chown=node:node /repo/libs/money/dist /repo/libs/money/dist
COPY --from=build --chown=node:node /repo/libs/contracts/package.json /repo/libs/contracts/
COPY --from=build --chown=node:node /repo/libs/contracts/dist /repo/libs/contracts/dist
COPY --from=build --chown=node:node /repo/apps/signals/package.json /repo/apps/signals/
COPY --from=build --chown=node:node /repo/apps/signals/dist /repo/apps/signals/dist

USER node
WORKDIR /repo/apps/signals
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION} PORT=3001
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
