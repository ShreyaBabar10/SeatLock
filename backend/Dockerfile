FROM node:24-alpine

WORKDIR /app

# Install production dependencies
COPY package*.json ./

RUN npm ci --omit=dev

# Copy application source
COPY src ./src

ENV NODE_ENV=production

EXPOSE 5000

# Run as non-root user
USER node

CMD ["node", "src/server.js"]