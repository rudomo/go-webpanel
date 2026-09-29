# ============================================================
# Build image produksi go-webpanel (Next.js 16, standalone)
# ============================================================

# --- Tahap 1: dependency -------------------------------------
# Pisahkan npm ci supaya layer node_modules ter-cache penuh
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- Tahap 2: build -------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# API_BASE_URL dipakai rewrite next.config.ts yang ter-bake saat build
# (bukan env runtime). Ubah backend = rebuild image.
ARG API_BASE_URL
ENV API_BASE_URL=$API_BASE_URL

# NEXT_PUBLIC_* di-inline ke bundle client saat build
ARG NEXT_PUBLIC_KABID_ROLES=kabid
ENV NEXT_PUBLIC_KABID_ROLES=$NEXT_PUBLIC_KABID_ROLES

RUN npm run build

# --- Tahap 3: runner ------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

# Copy output standalone (minimal) + aset statis yang dilayani server.js
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

# /login adalah path publik (balasan 200 walau belum login) — sehat = HTTP 200
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/login > /dev/null 2>&1 || exit 1

CMD ["node", "server.js"]