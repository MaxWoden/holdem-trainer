FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx --no-install prisma generate --config prisma7.config.ts && npm run build
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
USER node
CMD ["sh", "-ec", "npx --no-install prisma migrate deploy --config prisma7.config.ts && exec node dist/main.js"]
