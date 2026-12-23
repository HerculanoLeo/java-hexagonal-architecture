import { describe, expect, it } from 'vitest';

import { ROLES, hasRole, isPlatformAdmin } from './roles';
import { TipoAcesso } from './tipo-acesso';

describe('hasRole', () => {
	const usuario = {
		roles: [ROLES.USUARIOS],
		applicationType: TipoAcesso.SISTEMA,
	};
	const admin = {
		roles: [ROLES.ADMIN],
		applicationType: TipoAcesso.SISTEMA,
	};

	it('sem exigência → permitido', () => {
		expect(hasRole(usuario)).toBe(true);
	});

	it('exige qualquer uma das roles', () => {
		expect(
			hasRole(usuario, { roles: [ROLES.GRUPOS, ROLES.USUARIOS] }),
		).toBe(true);
		expect(hasRole(usuario, { roles: [ROLES.GRUPOS] })).toBe(false);
	});

	it('admin dispensa roles, mas não o tipo de aplicação', () => {
		expect(isPlatformAdmin(admin)).toBe(true);
		expect(hasRole(admin, { roles: [ROLES.CONFIGURACAO] })).toBe(true);
		expect(hasRole(admin, { applicationTypes: [TipoAcesso.CLIENTE] })).toBe(
			false,
		);
		expect(
			hasRole({ roles: [] }, { applicationTypes: [TipoAcesso.SISTEMA] }),
		).toBe(false);
	});
});
