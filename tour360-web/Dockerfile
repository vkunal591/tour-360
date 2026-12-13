FROM node:22-alpine AS builder
WORKDIR /app

COPY tour360-shared-contracts ./tour360-shared-contracts
WORKDIR /app/tour360-shared-contracts
RUN npm ci && npm run build

WORKDIR /app/tour360-web
COPY tour360-web/package*.json ./
RUN npm ci
COPY tour360-web ./
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app/tour360-web
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=builder /app/tour360-web/.next ./.next
COPY --from=builder /app/tour360-web/package*.json ./
COPY --from=builder /app/tour360-web/node_modules ./node_modules

EXPOSE 3000
CMD ["npm", "run", "start"]
