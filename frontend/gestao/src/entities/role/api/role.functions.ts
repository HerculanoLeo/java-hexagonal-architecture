import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { backend } from '@/shared/api/backend-client.server';
import { ROLES, roleMiddleware } from '@/shared/auth';

import { roleSchema } from '../model/role';
import type { Role } from '../model/role';

export const listRoles = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(ROLES.GRUPOS)])
	.handler(async ({ context }): Promise<Array<Role>> => {
		const rows = await backend(context.accessToken).get<unknown>(
			'/sistema/roles',
		);
		return z.array(roleSchema).parse(rows ?? []);
	});
