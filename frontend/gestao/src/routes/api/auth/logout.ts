import { createFileRoute } from '@tanstack/react-router';

import { logout } from '@/shared/auth/oidc-flow.server';

/** POST (form da mesma origem; CSRF global). Encerra a sessão local e segue para o logout do IdP. */
export const Route = createFileRoute('/api/auth/logout')({
	server: {
		handlers: {
			// GET não encerra sessão (evita logout por <img>/link de terceiros).
			GET: () =>
				new Response('Method Not Allowed', {
					status: 405,
					headers: { Allow: 'POST' },
				}),
			POST: async () =>
				new Response(null, {
					status: 303,
					headers: { Location: await logout() },
				}),
		},
	},
});
