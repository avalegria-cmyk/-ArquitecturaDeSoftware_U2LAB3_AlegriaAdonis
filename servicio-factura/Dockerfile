# Etapa 1: Construcción
FROM node:26-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: Producción
FROM node:26-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
# Usuario sin privilegios incluido en la imagen de Node
USER node
EXPOSE 3003
CMD ["npm", "run", "start:prod"]
