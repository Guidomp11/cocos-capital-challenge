# Base image
FROM node:20-alpine

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy package.json & lockfile
COPY package.json pnpm-lock.yaml .npmrc ./

# Install dependencies
RUN pnpm install --force

# Copy code
COPY . .

# Compile TypeScript
RUN pnpm build

# Production environment variables
ENV NODE_ENV=production
EXPOSE 3000

# Execute
CMD ["node", "dist/index.js"]
