import * as client from 'openid-client';

import { getServerEnv } from '@/shared/config/env.server';

let cached: { key: string; config: Promise<client.Configuration> } | undefined;

/** Discovery do issuer, memorizado por processo (refeito se a config mudar ou falhar). */
export function getOidcConfig(): Promise<client.Configuration> {
	const env = getServerEnv();
	const key = `${env.OIDC_ISSUER}|${env.OIDC_CLIENT_ID}`;
	if (cached?.key !== key) {
		const issuer = new URL(env.OIDC_ISSUER);
		const config = client
			.discovery(
				issuer,
				env.OIDC_CLIENT_ID,
				env.OIDC_CLIENT_SECRET,
				env.OIDC_CLIENT_SECRET ? undefined : client.None(),
				issuer.protocol === 'http:'
					? { execute: [client.allowInsecureRequests] }
					: undefined,
			)
			.catch((error: unknown) => {
				cached = undefined;
				throw error;
			});
		cached = { key, config };
	}
	return cached.config;
}

export function getRedirectUri() {
	return new URL('/api/auth/callback', getServerEnv().APP_URL).toString();
}

export function getPostLogoutRedirectUri() {
	return new URL('/login', getServerEnv().APP_URL).toString();
}

export { client };
