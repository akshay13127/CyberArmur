FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production image - just the dist folder
FROM alpine:3.19
RUN apk add --no-cache rsync
COPY --from=builder /app/dist /app/dist
CMD ["sh", "-c", "rsync -a /app/dist/ /dist/ && echo 'Frontend built'"]
