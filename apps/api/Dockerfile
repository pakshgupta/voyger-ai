# Voyager API. Build from this folder: docker build -t voyager-api apps/api

# Node 24 LTS: newer time zone data than 22 (reminders and Today use
# destination time zones; the startup log prints the tz version).
FROM node:24-bookworm-slim AS build
WORKDIR /app

# The API is installed with pnpm from its own lockfile (see pnpm-lock.yaml).
RUN npm install -g pnpm@12.11.2

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

USER node
EXPOSE 5000

# The host checks GET /api/v1/health/ready before sending traffic.
CMD ["node", "dist/main"]
