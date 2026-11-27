FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npm install -g wrangler@4 --no-audit --no-fund
COPY . .
EXPOSE 8080 8081
CMD ["node", "builder.mjs"]
