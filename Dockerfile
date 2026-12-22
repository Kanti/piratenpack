FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PARTYBOX_MODE=server PORT=8080 PARTYBOX_CONTROL_PORT=8081
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY tsconfig.json ./
COPY src ./src
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "--import", "tsx", "src/server/main.ts"]
