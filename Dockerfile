FROM node:lts-alpine
ENV NODE_ENV=production PORT=3000
# PDF download needs Chromium (several hundred MB extra): build with --build-arg WITH_PDF=1.
ARG WITH_PDF=0
RUN if [ "$WITH_PDF" = "1" ]; then apk add --no-cache chromium font-noto; fi
WORKDIR /app
COPY package.json dimensions.json generate.ts ./
COPY src ./src
COPY site ./site
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "site/server.ts"]
