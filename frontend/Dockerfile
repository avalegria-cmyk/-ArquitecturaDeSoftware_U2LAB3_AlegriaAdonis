# Etapa 1: Construcción
FROM node:26-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Dirección del API Gateway que usará el navegador
ARG VITE_API_URL=https://localhost:3000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build && sed -i "s|__API_URL__|$VITE_API_URL|" nginx.conf

# Etapa 2: Producción (esta imagen de Nginx se ejecuta sin root)
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY --from=builder /app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
