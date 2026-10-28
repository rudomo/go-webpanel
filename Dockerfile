# ============================================================
# Build image produksi go-webpanel (Next.js 16, standalone)
# ============================================================

# --- Tahap 1: dependency -------------------------------------
# Pisahkan npm ci supaya layer node_modules ter-cache penuh
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- Tahap 2: build -------------------------------------------
FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# API_BASE_URL dipakai rewrite next.config.ts yang ter-bake saat build
# (bukan env runtime). Ubah backend = rebuild image.
#
# ⚠️ JANGAN pernah mengirim AUTH_SECRET atau AUTH_KEYCLOAK_SECRET sebagai
# build arg. `output: standalone` meng-inline env server ke bundle saat build,
# sehingga nilainya akan tertanam permanen di dalam image dan terekam di
# metadata build — siapa pun yang menarik image itu bisa membacanya. Semua
# secret hanya boleh masuk lewat env saat runtime.
ARG API_BASE_URL
ENV API_BASE_URL=$API_BASE_URL

# Versi yang terbaca di peramban. Next.js hanya menyuntikkan `NEXT_PUBLIC_*`
# ke bundel klien (`src/features/reports/components/photo-frame.tsx` memakai
# ini untuk membetulkan host foto). Diturunkan dari build-arg yang sama supaya
# tetap satu sumber — jangan duplikasi jadi Actions Variable terpisah.
ENV NEXT_PUBLIC_API_BASE_URL=$API_BASE_URL

RUN npm run build

# --- Tahap 3: runner ------------------------------------------
FROM node:24-alpine AS runner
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