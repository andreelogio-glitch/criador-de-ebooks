FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./
COPY prisma ./prisma/
COPY src ./src/

# Install all dependencies (including dev for build)
RUN npm ci

# Generate Prisma client and build TypeScript
RUN npx prisma generate
RUN npx tsc

# Remove dev dependencies
RUN npm prune --production

EXPOSE 5000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
