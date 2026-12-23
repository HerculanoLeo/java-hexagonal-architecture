// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { parseServerEnvForTest, resolveLogLevel } from './env.server';

const base = {
	APP_URL: 'http://localhost:3000',
	BACKEND_URL: 'http://localhost:9000/api/v1',
	DATABASE_URL: 'postgresql://u:p@localhost:5432/db?schema=gestao',
	OIDC_ISSUER: 'https://keycloak.dummy.com/realms/starter',
	OIDC_CLIENT_ID: 'webapp',
	SESSION_SECRET: 'x'.repeat(32),
};

describe('env do servidor', () => {
	it('aplica defaults', () => {
		const env = parseServerEnvForTest({ ...base, OIDC_CLIENT_SECRET: '' });
		expect(env.OIDC_SCOPES).toBe('openid profile email');
		expect(env.OIDC_ROLES_CLAIMS).toBe('resource_access.starter.roles');
		expect(env.SESSION_MAX_AGE_SECONDS).toBe(28_800);
		expect(env.APP_TIME_ZONE).toBe('America/Sao_Paulo');
		expect(env.OIDC_CLIENT_SECRET).toBeUndefined();
		expect(env.LOG_LEVEL).toBeUndefined();
		expect(env.LOG_PRETTY).toBe(false);
	});

	it('LOG_LEVEL: explícito vence; padrão por NODE_ENV', () => {
		expect(resolveLogLevel({ NODE_ENV: 'production' })).toBe('info');
		expect(resolveLogLevel({ NODE_ENV: 'development' })).toBe('debug');
		expect(resolveLogLevel({ NODE_ENV: 'test' })).toBe('silent');
		expect(
			resolveLogLevel({ NODE_ENV: 'production', LOG_LEVEL: 'debug' }),
		).toBe('debug');
		expect(() =>
			parseServerEnvForTest({ ...base, LOG_LEVEL: 'verbose' }),
		).toThrow();
	});

	it('rejeita SESSION_SECRET curto e URLs inválidas', () => {
		expect(() =>
			parseServerEnvForTest({ ...base, SESSION_SECRET: 'curto' }),
		).toThrow();
		expect(() =>
			parseServerEnvForTest({ ...base, BACKEND_URL: 'nao-url' }),
		).toThrow();
	});
});
