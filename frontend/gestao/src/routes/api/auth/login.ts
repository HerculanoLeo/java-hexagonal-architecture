import { createFileRoute } from '@tanstack/react-router';

import { beginLogin } from '@/shared/auth/oidc-flow.server';

export const Route = createFileRoute('/api/auth/login')({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const redirect = new URL(request.url).searchParams.get('redirect');
				let location: string;
				try {
					location = await beginLogin(redirect);
				} catch {
					location = '/login?error=provider';
				}
				return new Response(null, {
					status: 302,
					headers: { Location: location, 'Cache-Control': 'no-store' },
				});
			},
		},
	},
});
