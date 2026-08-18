FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/package-lock.json ./client/
COPY server/package.json server/package-lock.json ./server/
RUN npm ci && npm ci --prefix server && npm ci --prefix client

COPY . .
RUN npm run build --prefix client

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_STORE=json

COPY package.json package-lock.json ./
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --omit=dev && npm ci --omit=dev --prefix server

COPY server ./server
COPY --from=build /app/client/dist ./client/dist

EXPOSE 8080
CMD ["npm", "start"]
