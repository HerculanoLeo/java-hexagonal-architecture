import { createMiddleware } from '@tanstack/react-start';
import { redirect } from '@tanstack/react-router';

import { ApiHttpError, isApiStatus } from '@/shared/api/api-error';

import { hasRole } from './roles';
import type { RoleRequirement } from './roles';
import { destroyCurrentSession, getCurrentSession } from './session.server';

/**
 * Obrigatório em toda server fn privada. Injeta `context.viewer` e `context.accessToken`.
 * Sem sessão → 401. Backend respondeu 401 → sessão encerrada e redirect para o login.
 */
export const authMiddleware = createMiddleware({ type: 'function' }).server(
	async ({ next }) => {
		const session = await getCurrentSession();
		if (!session) {
			throw new ApiHttpError(401, { message: 'Sessão expirada.' });
		}
		try {
			return await next({
				context: { viewer: session.viewer, accessToken: session.accessToken },
			});
		} catch (error) {
			if (isApiStatus(error, 401)) {
				await destroyCurrentSession();
				throw redirect({ to: '/login' });
			}
			throw error;
		}
	},
);

/** Exige ao menos uma das roles (admin-sistemas dispensa). Falha → 403. */
export function roleMiddleware(...roles: Array<string>) {
	return requirementMiddleware({ roles });
}

export function requirementMiddleware(requirement: RoleRequirement) {
	return createMiddleware({ type: 'function' })
		.middleware([authMiddleware])
		.server(({ next, context }) => {
			if (!hasRole(context.viewer, requirement)) {
				throw new ApiHttpError(403, { message: 'Acesso negado.' });
			}
			return next();
		});
}
