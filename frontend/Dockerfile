# Fly.io image (spec 050). Values that reach the browser are build arguments; server secrets are never passed here.
FROM node:22-alpine AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json .npmrc ./
RUN npm ci

FROM base AS builder
# Anything but "production" builds as staging: staging data, not indexed (lib/config/stage.ts).
ARG CONTEXT=staging
ARG WAITLIST_ONLY
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SELLER_NAME
ARG NEXT_PUBLIC_SUPPORT_EMAIL
ARG NEXT_PUBLIC_SELLER_LOCATION
ARG NEXT_PUBLIC_UPI_ID
ARG NEXT_PUBLIC_GUMROAD_PRO_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
# HOSTNAME: Docker sets it to the container id, and Next would listen only there.
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
