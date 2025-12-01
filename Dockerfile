# Simple Dockerfile for Node + SQLite app
FROM node:20-slim
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 4000
ENV PORT=4000
CMD ["node", "server.js"]
