import { createFileRoute } from '@tanstack/react-router';

import { ROLES, requireRoles } from '@/shared/auth';

export const Route = createFileRoute('/_auth/administracao/acesso/grupos')({
	beforeLoad: requireRoles(ROLES.GRUPOS),
});
