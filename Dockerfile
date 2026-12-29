# syntax=docker/dockerfile:1.7

ARG NODE_IMAGE=node:24.22.3-bookworm-slim

FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p /app/public /app/assets/demo /app/scripts /app/src/migrations
# Build sem banco e sem .env local; variáveis efêmeras existem apenas durante este RUN.
RUN PAYLOAD_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")" \
    DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" \
    PAYLOAD_PUSH="false" \
    SITE_URL="http://127.0.0.1:3000" \
    DEMO_MODE="true" \
    MEDIA_DIR="/tmp/build-media" \
    npm run build \
    && rm -rf /app/.next/cache /tmp/build-media

FROM base AS runner
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    MEDIA_DIR=/app/media \
    PAYLOAD_PUSH=false \
    NPM_CONFIG_CACHE=/tmp/.npm

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs --home-dir /home/nextjs --create-home --shell /usr/sbin/nologin nextjs

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/next.config.* ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/src ./src
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/assets ./assets

RUN mkdir -p /app/media /app/.next/cache /tmp/.npm \
    && chown -R nextjs:nodejs /app/media /app/.next/cache /tmp/.npm

USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
