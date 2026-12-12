# syntax=docker/dockerfile:1

FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# VITE_* values are compiled into the public bundle — never pass secrets here.
ARG VITE_API_PROTOCOL=https
ARG VITE_API_HOST
ARG VITE_API_PORT=443
ARG VITE_SESSION_LENGTH_MIN
ARG VITE_SESSION_LENGTH_REMINDER_BEFORE_END_MIN
ARG VITE_ASSET_MANUAL_REFRESH_TIME
ARG VITE_FEAR_AND_GREED_INDEX_REFRESH_TIME

RUN test -n "$VITE_API_HOST" || { echo "Build argument VITE_API_HOST is required" >&2; exit 1; }
RUN npm run build


FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

ARG VITE_API_PROTOCOL=https
ARG VITE_API_HOST
ARG VITE_API_PORT=443

# Allowed in the CSP connect-src; must match the API origin compiled into the bundle.
ENV API_ORIGIN=${VITE_API_PROTOCOL}://${VITE_API_HOST}:${VITE_API_PORT}

COPY docker/nginx/ /etc/nginx/templates/
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1
