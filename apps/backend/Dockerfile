# syntax=docker/dockerfile:1

# ---- Build stage ----
FROM node:20-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/package.json
RUN npm ci -w apps/backend

COPY apps/backend apps/backend
RUN npm run build -w apps/backend

# ---- Runtime stage ----
FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/package.json
RUN npm ci -w apps/backend --omit=dev && npm cache clean --force

COPY --from=build /app/apps/backend/dist apps/backend/dist

WORKDIR /app/apps/backend
EXPOSE 3000
CMD ["node", "dist/main.js"]
