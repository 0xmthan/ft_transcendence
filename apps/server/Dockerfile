FROM node:26-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN npm install -g pnpm@12.25.1
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/server/package.json apps/server/
COPY packages/shared/package.json packages/shared/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter @ft/server... --store-dir /pnpm/store

FROM node:26-alpine AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app

COPY --from=deps --chown=node:node /app ./
COPY --chown=node:node packages/shared/src packages/shared/src
COPY --chown=node:node apps/server/src apps/server/src
COPY --chown=node:node apps/server/drizzle apps/server/drizzle
USER node
EXPOSE 3000

CMD ["node", "apps/server/src/main.ts"]
