import { createFileRoute } from '@tanstack/react-router';

import { registerLoginHistory } from '@/entities/historico-login/server';
import { LoginError, completeLogin } from '@/shared/auth/oidc-flow.server';
import { getLogger } from '@/shared/lib/logger.server';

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
					const message = `auth login.callback resultado=erro motivo=${code}`;
					if (error instanceof LoginError) getLogger().warn(message);
					else getLogger().error({ err: error }, message);
					return redirectTo(`/login?error=${code}`);
				}
			},
		},
	},
});
