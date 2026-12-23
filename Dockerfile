FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PARTYBOX_MODE=server PORT=8080 PARTYBOX_CONTROL_PORT=8081 PARTYBOX_DATA=/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY tsconfig.json ./
COPY src ./src
# The parties. With a volume here they survive a new container: docker run -v piratenpack:/data
RUN install -d -o node -g node -m 700 /data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "--import", "tsx", "src/server/main.ts"]
