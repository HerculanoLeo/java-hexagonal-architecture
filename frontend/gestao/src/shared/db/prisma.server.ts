import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';
import { getServerEnv } from '@/shared/config/env.server';
import { getLogger } from '@/shared/lib/logger.server';

const globalForPrisma = globalThis as typeof globalThis & {
	gestaoPrisma?: PrismaClient;
};

function createPrisma() {
	const env = getServerEnv();
	const schema =
		new URL(env.DATABASE_URL).searchParams.get('schema') ?? undefined;
	const client = new PrismaClient({
		adapter: new PrismaPg(
			{ connectionString: env.DATABASE_URL },
			schema ? { schema } : undefined,
		),
		log: [
			{ emit: 'event', level: 'warn' },
			{ emit: 'event', level: 'error' },
		],
	});
	// Quem chamou loga a exceção com `err`; aqui só o rastro do Prisma (warn: integração degradada).
	client.$on('warn', (event) =>
		getLogger().warn(`prisma ${event.target} resultado=aviso ${event.message}`),
	);
	client.$on('error', (event) =>
		getLogger().warn(`prisma ${event.target} resultado=erro ${event.message}`),
	);
	return client;
}

/** Cliente único por processo. Sem log de parâmetros (tokens nunca vão para o log). */
export function getPrisma(): PrismaClient {
	globalForPrisma.gestaoPrisma ??= createPrisma();
	return globalForPrisma.gestaoPrisma;
}

export type { Prisma } from '@/generated/prisma/client';
