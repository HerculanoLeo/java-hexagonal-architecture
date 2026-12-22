import { SISTEMAS, hasRole } from '@/shared/auth/roles';
import type { RoleSubject } from '@/shared/auth/roles';

/** Linha da tabela `menus` (ou default). */
export interface MenuNode {
	id: string;
	parentId: string | null;
	label: string;
	description: string | null;
	icon: string | null;
	sortOrder: number;
	enabled: boolean;
	roles: Array<string>;
	route: string | null;
	externalUrl: string | null;
}

export interface MenuItem {
	id: string;
	label: string;
	description?: string;
	icon?: string;
	roles?: Array<string>;
	route?: string;
	externalUrl?: string;
	items: Array<MenuItem>;
}

type DefaultNode = Pick<MenuNode, 'id' | 'parentId' | 'label' | 'sortOrder'> &
	Partial<Omit<MenuNode, 'id' | 'parentId' | 'label' | 'sortOrder'>>;

const defaults: Array<DefaultNode> = [
	{
		id: 'administracao',
		parentId: null,
		label: 'Administração',
		description: 'Gestão administrativa do sistema',
		icon: 'Building2',
		sortOrder: 0,
	},
	{
		id: 'acesso',
		parentId: 'administracao',
		label: 'Acesso',
		description: 'Usuários, grupos e permissões',
		icon: 'ShieldCheck',
		sortOrder: 0,
	},
	{
		id: 'usuarios',
		parentId: 'acesso',
		label: 'Usuários',
		description: 'Gerencie usuários com acesso ao sistema',
		icon: 'Users',
		sortOrder: 0,
		roles: [SISTEMAS.USUARIOS],
		route: '/administracao/acesso/usuarios',
	},
	{
		id: 'grupos',
		parentId: 'acesso',
		label: 'Grupos',
		description: 'Organize perfis, grupos e permissões',
		icon: 'UserRound',
		sortOrder: 1,
		roles: [SISTEMAS.GRUPOS],
		route: '/administracao/acesso/grupos',
	},
	{
		id: 'seguranca',
		parentId: 'administracao',
		label: 'Segurança',
		description: 'Monitoramento e controle de sessões',
		icon: 'Shield',
		sortOrder: 1,
	},
	{
		id: 'usuarios-online',
		parentId: 'seguranca',
		label: 'Usuários Online',
		description: 'Visualize e revogue sessões ativas',
		icon: 'Activity',
		sortOrder: 0,
		roles: [SISTEMAS.SEGURANCA_USUARIOS_ONLINE],
		route: '/administracao/seguranca/usuarios-online',
	},
	{
		id: 'historico-logins',
		parentId: 'seguranca',
		label: 'Histórico de logins',
		description: 'Auditoria de logins bem-sucedidos',
		icon: 'History',
		sortOrder: 1,
		roles: [SISTEMAS.SEGURANCA_HISTORICO_LOGINS],
		route: '/administracao/seguranca/historico-logins',
	},
	{
		id: 'configuracoes',
		parentId: 'administracao',
		label: 'Configurações',
		description: 'Parâmetros gerais da área administrativa',
		icon: 'Settings',
		sortOrder: 2,
		roles: [SISTEMAS.CONFIGURACAO],
		route: '/administracao/configuracoes',
	},
];

export const DEFAULT_MENU_NODES: Array<MenuNode> = defaults.map((node) => ({
	description: null,
	icon: null,
	enabled: true,
	roles: [],
	route: null,
	externalUrl: null,
	...node,
}));

/** Nós planos → árvore ordenada por `sortOrder` (ignora desabilitados e órfãos). */
export function buildMenuTree(nodes: ReadonlyArray<MenuNode>): Array<MenuItem> {
	const enabled = nodes.filter((node) => node.enabled);
	const build = (parentId: string | null): Array<MenuItem> =>
		enabled
			.filter((node) => node.parentId === parentId)
			.sort((a, b) => a.sortOrder - b.sortOrder)
			.map((node) => ({
				id: node.id,
				label: node.label,
				description: node.description ?? undefined,
				icon: node.icon ?? undefined,
				roles: node.roles.length ? node.roles : undefined,
				route: node.route ?? undefined,
				externalUrl: node.externalUrl ?? undefined,
				items: build(node.id),
			}));
	return build(null);
}

/** Remove itens sem permissão e grupos que ficaram sem filhos nem destino. */
export function filterMenuByRoles(
	items: ReadonlyArray<MenuItem>,
	subject: RoleSubject,
): Array<MenuItem> {
	return items.flatMap((item) => {
		if (!hasRole(subject, { roles: item.roles })) return [];
		const children = filterMenuByRoles(item.items, subject);
		if (!children.length && !item.route && !item.externalUrl) return [];
		return [{ ...item, items: children }];
	});
}

export function isRouteActive(pathname: string, route: string | undefined) {
	if (!route) return false;
	if (route === '/') return pathname === '/';
	return pathname === route || pathname.startsWith(`${route}/`);
}

/** `true` se o item ou algum descendente corresponde à rota atual. */
export function containsActiveRoute(item: MenuItem, pathname: string): boolean {
	return (
		isRouteActive(pathname, item.route) ||
		item.items.some((child) => containsActiveRoute(child, pathname))
	);
}

/** Folhas navegáveis (atalhos da home). */
export function flattenMenuLeaves(
	items: ReadonlyArray<MenuItem>,
): Array<MenuItem> {
	return items.flatMap((item) =>
		item.items.length
			? flattenMenuLeaves(item.items)
			: item.route || item.externalUrl
				? [item]
				: [],
	);
}
