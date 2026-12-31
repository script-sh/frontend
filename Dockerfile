FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_MCP_URL
ARG NEXT_PUBLIC_CONSOLE_URL
ARG GCS_LOGO_BUCKET
ARG GCS_LOGO_OBJECT_LIGHT
ARG GCS_LOGO_OBJECT_DARK
ENV NEXT_PUBLIC_MCP_URL=${NEXT_PUBLIC_MCP_URL}
ENV NEXT_PUBLIC_CONSOLE_URL=${NEXT_PUBLIC_CONSOLE_URL}
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    GCS_LOGO_BUCKET=${GCS_LOGO_BUCKET} \
    GCS_LOGO_OBJECT_LIGHT=${GCS_LOGO_OBJECT_LIGHT} \
    GCS_LOGO_OBJECT_DARK=${GCS_LOGO_OBJECT_DARK} \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN test -n "$NEXT_PUBLIC_API_URL" && pnpm build

FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
RUN addgroup -g 10001 app && adduser -u 10001 -G app -D -H app
COPY --from=build --chown=root:root /app/.next/standalone ./
COPY --from=build --chown=root:root /app/.next/static ./.next/static
COPY --from=build --chown=root:root /app/public ./public
USER 10001:10001
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
    CMD ["wget", "-qO", "/dev/null", "http://127.0.0.1:3000/login"]
CMD ["node", "server.js"]
