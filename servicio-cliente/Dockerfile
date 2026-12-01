FROM oven/bun:1
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
# Usuario sin privilegios incluido en la imagen de Bun
USER bun
EXPOSE 3001
CMD ["bun", "run", "index.ts"]
