FROM node:22-alpine AS builder

WORKDIR /app

COPY server/package*.json ./server/
RUN cd server && npm ci --only=production

COPY client/package*.json ./client/
RUN cd client && npm ci

COPY server ./server
COPY client ./client

RUN cd client && npm run build

FROM node:22-alpine

WORKDIR /app

RUN npm install -g serve

COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/src ./server/src
COPY --from=builder /app/server/package.json ./server/
COPY --from=builder /app/client/dist ./client/dist

ENV NODE_ENV=production
ENV PORT=3001
ENV CLIENT_URL=http://localhost:3001

EXPOSE 3001

CMD ["node", "server/src/index.js"]
