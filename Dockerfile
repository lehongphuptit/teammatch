FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node . .
RUN node build.mjs && mkdir -p /data && chown node:node /data
USER node
ENV PORT=43921 TEAMMATCH_DB_PATH=/data/teammatch.sqlite
EXPOSE 43921
CMD ["node","local-server.mjs"]
