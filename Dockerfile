# ============================================================
#  Stage 1 — Build Angular
# ============================================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# `build-demo` pour l'image de démonstration (branche demo).
ARG BUILD_SCRIPT=build-docker
RUN npm run $BUILD_SCRIPT

# ============================================================
#  Stage 2 — Nginx
# ============================================================
FROM nginx:1.25-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/molecule-plus-front/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
