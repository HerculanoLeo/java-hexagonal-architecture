import { createFileRoute } from '@tanstack/react-router';

import { registerLoginHistory } from '@/entities/historico-login/server';
import { LoginError, completeLogin } from '@/shared/auth/oidc-flow.server';

function redirectTo(location: string) {
	return new Response(null, { status: 302, headers: { Location: location } });
}

export const Route = createFileRoute('/api/auth/callback')({
	server: {
		handlers: {
			GET: async ({ request }) => {
				try {
					const login = await completeLogin(new URL(request.url));
					void registerLoginHistory(login.accessToken, login.viewer);
					return redirectTo(login.redirectTo);
				} catch (error) {
					const code = error instanceof LoginError ? error.code : 'exchange';
					return redirectTo(`/login?error=${code}`);
				}
			},
		},
	},
});
