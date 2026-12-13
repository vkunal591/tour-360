FROM node:22-alpine AS builder
WORKDIR /app

COPY tour360-shared-contracts ./tour360-shared-contracts
WORKDIR /app/tour360-shared-contracts
RUN npm ci && npm run build

WORKDIR /app/tour360-admin
COPY tour360-admin/package*.json ./
RUN npm ci
COPY tour360-admin ./
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app/tour360-admin
ENV NODE_ENV=production
ENV PORT=3001
COPY --from=builder /app/tour360-admin/.next ./.next
COPY --from=builder /app/tour360-admin/package*.json ./
COPY --from=builder /app/tour360-admin/node_modules ./node_modules

EXPOSE 3001
CMD ["npm", "run", "start"]
