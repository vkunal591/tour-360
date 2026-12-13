FROM node:22-alpine AS builder
WORKDIR /app

COPY tour360-shared-contracts ./tour360-shared-contracts
WORKDIR /app/tour360-shared-contracts
RUN npm ci && npm run build

WORKDIR /app/tour360-backend
COPY tour360-backend/package*.json ./
RUN npm ci
COPY tour360-backend ./
RUN npx prisma generate && npm run build

FROM node:22-alpine AS runner
WORKDIR /app/tour360-backend
ENV NODE_ENV=production
COPY --from=builder /app/tour360-shared-contracts /app/tour360-shared-contracts
COPY --from=builder /app/tour360-backend/package*.json ./
COPY --from=builder /app/tour360-backend/node_modules ./node_modules
COPY --from=builder /app/tour360-backend/dist ./dist
COPY --from=builder /app/tour360-backend/prisma ./prisma

EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main"]
