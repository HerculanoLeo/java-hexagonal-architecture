import 'dotenv/config';

import {PrismaPg} from '@prisma/adapter-pg';

import {PrismaClient} from '../src/generated/prisma/client';
import {DEFAULT_MENU_NODES} from '../src/entities/menu/model/menu';
import {
    DEFAULT_PLATFORM_SETTINGS,
    PLATFORM_SETTINGS_ID,
} from '../src/entities/platform-settings/model/platform-settings';

const connectionString =
	process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
if (!connectionString)
	throw new Error('DATABASE_MIGRATION_URL ou DATABASE_URL não definido.');

const schema =
	new URL(connectionString).searchParams.get('schema') ?? undefined;
const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString }, schema ? { schema } : undefined),
});

function depth(id: string, seen = new Set<string>()): number {
	const node = DEFAULT_MENU_NODES.find((item) => item.id === id);
	if (!node?.parentId || seen.has(id)) return 0;
	seen.add(id);
	return 1 + depth(node.parentId, seen);
}

async function main() {
	const { logoUrl, ...settings } = DEFAULT_PLATFORM_SETTINGS;
	await prisma.platformSettings.upsert({
		where: { id: PLATFORM_SETTINGS_ID },
		create: { id: PLATFORM_SETTINGS_ID, ...settings, logoUrl: logoUrl || null },
		update: {},
	});

	// Pais antes dos filhos (FK parentId).
	const nodes = [...DEFAULT_MENU_NODES].sort(
		(a, b) => depth(a.id) - depth(b.id),
	);
	for (const node of nodes) {
		await prisma.menu.upsert({
			where: { id: node.id },
			create: node,
			update: {},
		});
	}

	console.info(`Seed: settings + ${nodes.length} itens de menu.`);
}

main()
	.catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
