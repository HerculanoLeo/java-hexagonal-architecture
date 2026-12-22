# Runtime only — `pnpm build` (prisma generate + vite build) roda na pipeline antes do docker build.
# O Nitro empacota o servidor e as dependências em .output/; só o Prisma CLI é instalado para migrations.
FROM node:26-slim

ENV NODE_ENV=production
ENV PORT=3000

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl curl \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN npm install --no-save --no-audit --no-fund prisma@7.10.1 dotenv@18.0.10

COPY .output ./.output
COPY prisma ./prisma
COPY prisma.config.ts ./

USER node
EXPOSE 3000

HEALTHCHECK --interval=1m --timeout=15s --retries=5 \
	CMD curl --fail http://localhost:3000/health || exit 1

CMD ["sh", "-c", "npx prisma migrate deploy && node .output/server/index.mjs"]
