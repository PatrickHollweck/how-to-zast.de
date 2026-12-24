# Stage 1: Build
FROM node:24-alpine AS builder
WORKDIR /app

# Erst package-Dateien kopieren (nutzt Docker Layer-Caching)
COPY package*.json ./
RUN npm ci

# Restlichen Source-Code kopieren und bauen
COPY . .

# Schlaegt ein Test fehl, bricht das Deployment ab und die alte Version bleibt online
RUN npm run start:test

RUN npm run build:prod

# Stage 2: Auslieferung mit Nginx
FROM nginx:alpine

# Gebaute dist-Dateien in den Nginx-Webroot kopieren
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
