# Образ для розгортання на будь-якому хостингу з підтримкою Docker.
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY server/package*.json server/
COPY client/package*.json client/
RUN npm ci --prefix server --omit=dev && npm ci --prefix client
COPY . .
RUN npm run build --prefix client && rm -rf client/node_modules
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/src/index.js"]
