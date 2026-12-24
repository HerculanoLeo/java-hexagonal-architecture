import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';

import { navigationQueryOptions } from '@/entities/menu';
import { viewerProfileQueryOptions } from '@/entities/viewer';
import { AppShell } from '@/widgets/app-shell';
import { getViewer } from '@/shared/auth';
import { ErrorPanel } from '@/shared/ui/error-panel';

export const Route = createFileRoute('/_auth')({
	beforeLoad: async ({ location }) => {
		const viewer = await getViewer();
		if (!viewer) {
			throw redirect({ to: '/login', search: { redirect: location.href } });
		}
		return { viewer };
	},
	loader: ({ context }) =>
		Promise.all([
			context.queryClient.ensureQueryData(navigationQueryOptions()),
			context.queryClient.ensureQueryData(viewerProfileQueryOptions()),
		]),
	component: AuthLayout,
	errorComponent: (props) => (
		<div className="flex min-h-svh items-center justify-center p-6">
			<ErrorPanel {...props} />
		</div>
	),
});

function AuthLayout() {
	const { viewer } = Route.useRouteContext();
	const { data: menus } = useSuspenseQuery(navigationQueryOptions());
	const { data: profile } = useSuspenseQuery(viewerProfileQueryOptions());

	return (
		<AppShell
			menus={menus}
			user={{ name: profile.nome || viewer.name, grupo: profile.grupo?.nome }}
		>
			<Outlet />
		</AppShell>
	);
}
