FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --chown=node:node package.json server.js index.html styles.css ./
COPY --chown=node:node src ./src
COPY --chown=node:node assets ./assets
USER node
EXPOSE 8123
CMD ["node", "server.js"]
