import { describe, expect, it } from 'vitest';

import {
	APPLICATION_TYPE_CLAIM,
	decodeJwtPayload,
	extractRoles,
	extractString,
	parseClaimPaths,
} from './claims';
import { TipoAcesso } from './tipo-acesso';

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

	it('une roles de vários paths e remove "/" inicial de grupos', () => {
		const claims = {
			realm_access: { roles: ['usuarios-sistemas', 'offline_access'] },
			groups: ['/grupos-sistemas', 'usuarios-sistemas'],
			resource_access: { webapp: { roles: ['configuracao-sistemas'] } },
		};
		expect(
			extractRoles(
				claims,
				parseClaimPaths(
					' realm_access.roles, groups ,resource_access.webapp.roles,',
				),
			),
		).toEqual([
			'usuarios-sistemas',
			'offline_access',
			'grupos-sistemas',
			'configuracao-sistemas',
		]);
	});

	it('lê strings por path com ponto literal na chave ausente', () => {
		expect(
			extractString(
				{ application: { type: TipoAcesso.SISTEMA } },
				APPLICATION_TYPE_CLAIM,
			),
		).toBe(TipoAcesso.SISTEMA);
		expect(
			extractString({ application: { type: '  ' } }, APPLICATION_TYPE_CLAIM),
		).toBeUndefined();
	});
});
