import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
		seed: 'tsx prisma/seed.ts',
	},
	datasource: {
		// Fallback permite `prisma generate` sem banco (build/CI).
		url:
			process.env.DATABASE_URL ??
			'postgresql://null:null@localhost:5432/null?schema=gestao',
	},
});
