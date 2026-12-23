import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

const schema = {
	NODE_ENV: z
		.enum(['development', 'test', 'production'])
		.default('development'),
	VERSION: z.string().default('0.0.0'),
	APP_URL: z.url(),
	BACKEND_URL: z.url(),
	DATABASE_URL: z.url(),
	OIDC_ISSUER: z.url(),
	OIDC_CLIENT_ID: z.string().min(1),
	OIDC_CLIENT_SECRET: z.string().optional(),
	OIDC_SCOPES: z.string().default('openid profile email'),
	OIDC_ROLES_CLAIMS: z.string().default('resource_access.starter.roles'),
	SESSION_SECRET: z.string().min(32),
	SESSION_COOKIE_NAME: z.string().optional(),
	SESSION_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(28_800),
	/** Fuso usado para converter filtros de data (`yyyy-MM-dd`) em intervalos ISO. */
	APP_TIME_ZONE: z.string().default('America/Sao_Paulo'),
};

export type ServerEnv = ReturnType<typeof parseServerEnv>;

function parseServerEnv(runtimeEnv: Record<string, string | undefined>) {
	return createEnv({
		server: schema,
		runtimeEnv,
		emptyStringAsUndefined: true,
	});
}

let cached: ServerEnv | undefined;

/** Lido sob demanda (por request), nunca em module scope. */
export function getServerEnv(): ServerEnv {
	cached ??= parseServerEnv(process.env);
	return cached;
}

export function parseServerEnvForTest(
	runtimeEnv: Record<string, string | undefined>,
) {
	return parseServerEnv(runtimeEnv);
}

export function isProduction() {
	return getServerEnv().NODE_ENV === 'production';
}

export function getSessionCookieName() {
	const env = getServerEnv();
	if (env.SESSION_COOKIE_NAME) return env.SESSION_COOKIE_NAME;
	return env.NODE_ENV === 'production' ? '__Host-gestao.sid' : 'gestao.sid';
}
