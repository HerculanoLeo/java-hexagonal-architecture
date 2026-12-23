# Runtime only — `pnpm build` (prisma generate + vite build) roda na pipeline antes do docker build.
# O Nitro empacota o servidor e as dependências em .output/; só o Prisma CLI é instalado para migrations.
FROM node:26-slim

ARG OPENBAO_VERSION=2.7.1

ENV NODE_ENV=production
ENV PORT=3000

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl curl ca-certificates tar \
	&& ARCH="$(uname -m)" \
	&& case "$ARCH" in \
		x86_64|amd64) BAO_ARCH=amd64 ;; \
		aarch64|arm64) BAO_ARCH=arm64 ;; \
		*) echo "unsupported arch: $ARCH" >&2; exit 1 ;; \
	esac \
	&& curl -fsSL \
		"https://github.com/openbao/openbao/releases/download/v${OPENBAO_VERSION}/openbao_${OPENBAO_VERSION}_linux_${BAO_ARCH}.tar.gz" \
		-o /tmp/openbao.tar.gz \
	&& mkdir -p /tmp/openbao \
	&& tar -xzf /tmp/openbao.tar.gz -C /tmp/openbao \
	&& install -m 0755 "$(find /tmp/openbao -type f -name bao | head -n1)" /usr/local/bin/bao \
	&& rm -rf /tmp/openbao /tmp/openbao.tar.gz \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN npm install --no-save --no-audit --no-fund prisma@7.10.1 dotenv@18.0.10

COPY .output ./.output
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY start.sh docker-entrypoint.sh ./
RUN chmod +x start.sh docker-entrypoint.sh

USER node
EXPOSE 3000

HEALTHCHECK --interval=1m --timeout=15s --retries=5 \
	CMD curl --fail http://localhost:3000/health || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
