# Stage 1: Build
# Nicht alpine: tsgolint (typbasiertes Linting) braucht glibc
FROM node:26-slim AS builder
WORKDIR /app

# Erst package-Dateien kopieren (nutzt Docker Layer-Caching)
COPY package*.json ./
RUN npm ci

# Restlichen Source-Code kopieren und bauen
COPY . .

# Schlaegt eine Pruefung fehl, bricht das Deployment ab und die alte Version bleibt online
RUN npm run codecheck

RUN npm run build:prod

# Stage 2: Auslieferung mit Nginx
FROM nginx:alpine

# Gebaute dist-Dateien in den Nginx-Webroot kopieren
COPY --from=builder /app/dist /usr/share/nginx/html

# Cache-Header
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
