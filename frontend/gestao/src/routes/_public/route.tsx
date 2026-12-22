import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';

import { getViewer } from '@/shared/auth';

/** Páginas só para visitantes (login, register): com sessão → início. */
export const Route = createFileRoute('/_public')({
	beforeLoad: async () => {
		const viewer = await getViewer();
		if (viewer) throw redirect({ to: '/' });
	},
	component: Outlet,
});
