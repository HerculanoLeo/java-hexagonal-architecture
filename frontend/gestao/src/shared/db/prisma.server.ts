import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';
import { getServerEnv } from '@/shared/config/env.server';

const globalForPrisma = globalThis as typeof globalThis & {
	gestaoPrisma?: PrismaClient;
};

/** Cliente único por processo. Sem log de parâmetros (tokens nunca vão para o log). */
export function getPrisma(): PrismaClient {
	if (!globalForPrisma.gestaoPrisma) {
		const env = getServerEnv();
		const schema =
			new URL(env.DATABASE_URL).searchParams.get('schema') ?? undefined;
		globalForPrisma.gestaoPrisma = new PrismaClient({
			adapter: new PrismaPg(
				{ connectionString: env.DATABASE_URL },
				schema ? { schema } : undefined,
			),
			log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
		});
	}
	return globalForPrisma.gestaoPrisma;
}

export type { Prisma } from '@/generated/prisma/client';
