# SmartCompile server image, for running several copies behind a load balancer
# (E2E Networks scale group; see docs/DEPLOY-E2E.md). Railway still builds with Nixpacks
# (railway.json) and does not use this file.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production \
    PORT=3101 \
    HOST=0.0.0.0 \
    MULTI_INSTANCE=true

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .
RUN npm run build

USER node
EXPOSE 3101

# Same test the load balancer uses: answers 200 only while this copy can reach the database.
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3101/api/health || exit 1

# node directly (not npm start), so SIGTERM from a scale-down reaches the server and it
# writes what is waiting before it exits.
CMD ["node", "server.mjs"]
