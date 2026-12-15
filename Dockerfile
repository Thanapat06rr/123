FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 DOCKER_BUILD=1 DASHBOARD_MODE=summary
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY next.config.mjs postcss.config.mjs tsconfig.json ./
COPY app ./app
COPY public ./public
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:3000/login').then(async r=>{if(!r.ok||!(await r.text()).includes('name=\"password\"'))process.exit(1)})"]
CMD ["node","server.js"]
