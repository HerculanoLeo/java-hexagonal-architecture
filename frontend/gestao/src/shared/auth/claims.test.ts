import { describe, expect, it } from 'vitest';

import { decodeJwtPayload, extractRoles, parseClaimPaths } from './claims';

function jwt(payload: object) {
	const encode = (value: object) =>
		Buffer.from(JSON.stringify(value)).toString('base64url');
	return `${encode({ alg: 'none' })}.${encode(payload)}.sig`;
}

describe('claims', () => {
	it('decodifica o payload (inclusive UTF-8) e tolera token inválido', () => {
		expect(decodeJwtPayload(jwt({ name: 'João' }))).toEqual({ name: 'João' });
		expect(decodeJwtPayload('invalido')).toBeUndefined();
		expect(decodeJwtPayload('a.%%%.c')).toBeUndefined();
		expect(decodeJwtPayload(undefined)).toBeUndefined();
	});

	it('lê só as client roles do client configurado', () => {
		const claims = {
			realm_access: { roles: ['usuarios', 'offline_access'] },
			resource_access: {
				starter: { roles: ['configuracao'] },
				outro: { roles: ['grupos'] },
			},
		};
		expect(
			extractRoles(claims, parseClaimPaths('resource_access.starter.roles')),
		).toEqual(['configuracao']);
	});

	it('une roles de vários paths e remove "/" inicial de grupos', () => {
		const claims = {
			groups: ['/grupos', 'usuarios'],
			resource_access: { starter: { roles: ['configuracao', 'usuarios'] } },
		};
		expect(
			extractRoles(
				claims,
				parseClaimPaths(' resource_access.starter.roles, groups ,'),
			),
		).toEqual(['configuracao', 'usuarios', 'grupos']);
	});
});
