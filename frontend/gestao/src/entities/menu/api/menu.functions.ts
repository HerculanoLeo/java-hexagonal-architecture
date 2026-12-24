import { createServerFn } from '@tanstack/react-start';

import { authMiddleware } from '@/shared/auth';

import { filterMenuByRoles } from '../model/menu';
import type { MenuItem } from '../model/menu';
import { loadMenuTree } from './menu.server';

/** Menu já filtrado pelas roles do usuário (filtro no servidor). */
export const getNavigation = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.handler(async ({ context }): Promise<Array<MenuItem>> =>
		filterMenuByRoles(await loadMenuTree(), context.viewer),
	);
