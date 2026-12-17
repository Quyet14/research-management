# syntax=docker/dockerfile:1
FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm ci

# Mục tiêu "migrate": chạy migration và seed (một lần, trước khi API khởi động)
FROM deps AS migrate
COPY . .
RUN npx prisma generate
CMD ["npx", "prisma", "migrate", "deploy"]

FROM migrate AS build
RUN npx nest build

FROM base AS prod-deps
COPY package*.json ./
RUN npm ci --omit=dev

# Một image, hai tiến trình: API (mặc định) và worker (command: node dist/worker.js)
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/dist ./dist
COPY --from=build /app/bvhn-2026 ./bvhn-2026
COPY package.json ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
