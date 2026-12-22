import { redirect } from '@tanstack/react-router';

import { hasRole } from './roles';
import type { Viewer } from './viewer';

/** `beforeLoad` de rota filha de `_auth`: sem a role → `/unauthorized` (UX; o servidor também checa). */
export function requireRoles(...roles: Array<string>) {
	return ({ context }: { context: { viewer: Viewer } }) => {
		if (!hasRole(context.viewer, { roles })) {
			throw redirect({ to: '/unauthorized' });
		}
	};
}
