import { getPrisma } from '@/shared/db/prisma.server';

import { DEFAULT_MENU_NODES, buildMenuTree } from '../model/menu';
import type { MenuItem } from '../model/menu';

const CACHE_TTL_MS = 60_000;
let cache: { tree: Array<MenuItem>; at: number } | undefined;

/** Árvore completa (sem filtro de role). Tabela vazia → defaults. */
export async function loadMenuTree(): Promise<Array<MenuItem>> {
	if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.tree;
	const nodes = await getPrisma().menu.findMany({
		orderBy: [{ sortOrder: 'asc' }],
	});
	const tree = buildMenuTree(nodes.length ? nodes : DEFAULT_MENU_NODES);
	cache = { tree, at: Date.now() };
	return tree;
}
