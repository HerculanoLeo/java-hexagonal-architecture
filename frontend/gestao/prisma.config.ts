import 'dotenv/config';
import {defineConfig} from 'prisma/config';

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
		seed: 'tsx prisma/seed.ts',
	},
	datasource: {
		// CLI (migrate/db execute) usa DATABASE_MIGRATION_URL quando definida;
		// fallback para DATABASE_URL (dev local) e URL dummy para `prisma generate` sem banco (build/CI).
		url:
			process.env.DATABASE_MIGRATION_URL ??
			process.env.DATABASE_URL ??
			'postgresql://null:null@localhost:5432/null?schema=gestao',
	},
});
