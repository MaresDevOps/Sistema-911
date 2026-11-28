# syntax=docker/dockerfile:1

# ---- Build stage ----
FROM node:20-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/frontend/package.json apps/frontend/package.json
RUN npm ci -w apps/frontend

COPY apps/frontend apps/frontend

ARG VITE_API_URL
ARG VITE_SIP_DOMAIN
ARG VITE_SIP_WS
ARG VITE_SIP_EXTENSION
ENV VITE_API_URL=$VITE_API_URL \
    VITE_SIP_DOMAIN=$VITE_SIP_DOMAIN \
    VITE_SIP_WS=$VITE_SIP_WS \
    VITE_SIP_EXTENSION=$VITE_SIP_EXTENSION

RUN npm run build -w apps/frontend

# ---- Serve stage ----
FROM nginx:1.27-alpine
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
