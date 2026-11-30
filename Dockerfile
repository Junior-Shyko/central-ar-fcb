# Build do React e do servidor.
# --ignore-scripts: o better-sqlite3 já traz o binário pronto; sem isso o npm exige Python.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --ignore-scripts
COPY tsconfig.base.json ./
COPY server server
COPY web web
RUN npm run build

# Imagem final: só o necessário para rodar
FROM node:22-bookworm-slim
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --ignore-scripts --omit=dev --workspace=server && npm cache clean --force
COPY server/migrations server/migrations
COPY server/scripts server/scripts
COPY server/src server/src
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/web/dist web/dist
RUN mkdir -p server/data && chown node:node server/data
USER node
EXPOSE 3000
CMD ["node", "server/dist/index.js"]
