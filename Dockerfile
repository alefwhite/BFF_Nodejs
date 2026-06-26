# Stage 1: Build
FROM node:24-alpine AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml tsconfig.json ./
RUN pnpm install --frozen-lockfile

COPY src ./src
RUN pnpm build

# Stage 2: Production
FROM node:24-alpine AS runner

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml tsconfig.json ./
RUN pnpm install --prod --frozen-lockfile

COPY --from=builder /app/dist ./dist
# We copy src/.env if it exists, or it can be mounted/supplied via compose
COPY src/.env ./src/.env

EXPOSE 8080

CMD ["node", "dist/server.js"]
