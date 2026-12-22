import { createFileRoute } from '@tanstack/react-router';

import { SISTEMAS, requireRoles } from '@/shared/auth';

export const Route = createFileRoute('/_auth/administracao/acesso/usuarios')({
	beforeLoad: requireRoles(SISTEMAS.USUARIOS),
});
