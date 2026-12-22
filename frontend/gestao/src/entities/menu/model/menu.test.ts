import { describe, expect, it } from 'vitest';

import { SISTEMAS } from '@/shared/auth/roles';

import {
	DEFAULT_MENU_NODES,
	buildMenuTree,
	containsActiveRoute,
	filterMenuByRoles,
	flattenMenuLeaves,
	isRouteActive,
} from './menu';
import type { MenuNode } from './menu';

describe('menu', () => {
	const tree = buildMenuTree(DEFAULT_MENU_NODES);

	it('monta a árvore ordenada a partir dos nós planos', () => {
		expect(tree.map((item) => item.id)).toEqual(['administracao']);
		expect(tree[0].items.map((item) => item.id)).toEqual([
			'acesso',
			'seguranca',
			'configuracoes',
		]);
		expect(tree[0].items[0].items.map((item) => item.id)).toEqual([
			'usuarios',
			'grupos',
		]);
	});

	it('ignora nós desabilitados', () => {
		const nodes: Array<MenuNode> = DEFAULT_MENU_NODES.map((node) =>
			node.id === 'seguranca' ? { ...node, enabled: false } : node,
		);
		const ids = flattenMenuLeaves(buildMenuTree(nodes)).map((item) => item.id);
		expect(ids).not.toContain('usuarios-online');
	});

	it('filtra por roles e remove grupos vazios', () => {
		const filtered = filterMenuByRoles(tree, { roles: [SISTEMAS.GRUPOS] });
		expect(flattenMenuLeaves(filtered).map((item) => item.id)).toEqual([
			'grupos',
		]);
		expect(filtered[0].items.map((item) => item.id)).toEqual(['acesso']);
		expect(filterMenuByRoles(tree, { roles: [] })).toEqual([]);
	});

	it('admin vê todos os itens', () => {
		const leaves = flattenMenuLeaves(
			filterMenuByRoles(tree, { roles: [SISTEMAS.ADMIN] }),
		);
		expect(leaves).toHaveLength(5);
	});

	it('detecta rota ativa por prefixo de segmento', () => {
		expect(
			isRouteActive(
				'/administracao/acesso/usuarios/123',
				'/administracao/acesso/usuarios',
			),
		).toBe(true);
		expect(
			isRouteActive(
				'/administracao/acesso/usuarios-x',
				'/administracao/acesso/usuarios',
			),
		).toBe(false);
		expect(isRouteActive('/me', '/')).toBe(false);
		expect(containsActiveRoute(tree[0], '/administracao/configuracoes')).toBe(
			true,
		);
	});
});
