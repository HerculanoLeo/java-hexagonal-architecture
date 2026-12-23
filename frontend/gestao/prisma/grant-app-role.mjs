import 'dotenv/config';
import {execFileSync} from 'node:child_process';

function quoteIdent(ident) {
	return `"${ident.replaceAll('"', '""')}"`;
}

function parseUrl(raw, label) {
	try {
		return new URL(raw);
	} catch {
		throw new Error(`prisma grant: ${label} inválida`);
	}
}

const migrationUrlRaw = process.env.DATABASE_MIGRATION_URL?.trim();
if (!migrationUrlRaw) {
	process.stdout.write(
		'prisma grant resultado=ignorado motivo=sem_migration_url\n',
	);
	process.exit(0);
}

const appUrlRaw = process.env.DATABASE_URL?.trim();
const migrationUrl = parseUrl(migrationUrlRaw, 'DATABASE_MIGRATION_URL');
const appUrl = appUrlRaw ? parseUrl(appUrlRaw, 'DATABASE_URL') : undefined;

const migrationRole = decodeURIComponent(migrationUrl.username || '');
const appRole =
	process.env.DATABASE_APP_ROLE?.trim() ||
	(appUrl ? decodeURIComponent(appUrl.username || '') : '');

if (!appRole) {
	process.stdout.write(
		'prisma grant resultado=ignorado motivo=sem_app_role\n',
	);
	process.exit(0);
}

if (appRole === migrationRole) {
	process.stdout.write(
		`prisma grant role=${appRole} resultado=ignorado motivo=mesmo_usuario\n`,
	);
	process.exit(0);
}

const schema =
	appUrl?.searchParams.get('schema')?.trim() ||
	migrationUrl.searchParams.get('schema')?.trim() ||
	'gestao';

const s = quoteIdent(schema);
const r = quoteIdent(appRole);

const sql = [
	`GRANT USAGE ON SCHEMA ${s} TO ${r};`,
	`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${s} TO ${r};`,
	`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA ${s} TO ${r};`,
	`ALTER DEFAULT PRIVILEGES IN SCHEMA ${s} GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${r};`,
	`ALTER DEFAULT PRIVILEGES IN SCHEMA ${s} GRANT USAGE, SELECT ON SEQUENCES TO ${r};`,
	`REVOKE ALL ON TABLE ${s}."_prisma_migrations" FROM ${r};`,
].join('\n');

execFileSync('npx', ['prisma', 'db', 'execute', '--stdin'], {
	input: sql,
	stdio: ['pipe', 'inherit', 'inherit'],
});

process.stdout.write(
	`prisma grant schema=${schema} role=${appRole} resultado=ok\n`,
);
