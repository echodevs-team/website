# Use a reviewed, immutable Debian/glibc Node 24 image digest for release builds.
ARG NODE_IMAGE=node:24.21.0-bookworm-slim
FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN test "$(node --version)" = 'v24.21.0' && test "$(npm --version)" = '11.19.0'

FROM base AS build
ENV CI=true
COPY package.json package-lock.json ./
RUN npm ci --include=optional --ignore-scripts --no-audit --no-fund
COPY next.config.ts next-env.d.ts postcss.config.mjs tsconfig.json ./
COPY src/ ./src/
COPY public/ ./public/
RUN npm run build && rm -rf .next/cache

FROM base AS production-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --include=optional --ignore-scripts --no-audit --no-fund

FROM base AS runtime
ENV NODE_ENV=production ECHO_BIND_ADDRESS=0.0.0.0 PORT=3000 INQUIRIES_ENABLED=false ECHO_PUBLIC_INDEXING=false
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/public ./public
COPY --from=build /app/.next ./.next
COPY --from=production-deps /app/node_modules ./node_modules
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
# Liveness only. Check DB-backed routes separately for readiness.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/robots.txt', {signal: AbortSignal.timeout(3000)}).then(r => {if (!r.ok) process.exitCode = 1}).catch(() => {process.exitCode = 1})"]
CMD ["sh", "-c", "exec node node_modules/next/dist/bin/next start --hostname \"$ECHO_BIND_ADDRESS\" --port \"$PORT\""]
