FROM node:20-alpine AS builder

WORKDIR /app

# Install deps first (cached layer unless package.json changes)
COPY package.json ./
RUN npm install --legacy-peer-deps

# CACHEBUST arg - increment in docker-compose to force fresh COPY
ARG CACHEBUST=1

# Copy source (layer invalidated when CACHEBUST changes)
COPY . .
RUN npm run build

# ── Production image ─────────────────────────────────────────────
FROM alpine:3.19
RUN apk add --no-cache rsync
COPY --from=builder /app/dist /app/dist
CMD ["sh", "-c", "rsync -a /app/dist/ /dist/ && echo 'Frontend build complete'"]
