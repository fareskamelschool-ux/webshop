FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY apps/api/package*.json apps/api/
COPY apps/shared/package*.json apps/shared/
RUN npm ci

COPY . .
RUN npm run --workspace @webshop/api build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY apps/api/package*.json apps/api/
COPY apps/shared/package*.json apps/shared/
RUN npm ci --omit=dev

COPY --from=builder /app/dist/api ./dist/api

EXPOSE 3001
CMD ["node", "dist/api/index.js"]
