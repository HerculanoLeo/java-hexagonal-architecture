import { describe, expect, it } from 'vitest';

import { SISTEMAS, hasRole, isPlatformAdmin } from './roles';
import { TipoAcesso } from './tipo-acesso';

describe('hasRole', () => {
	const usuario = {
		roles: [SISTEMAS.USUARIOS],
		applicationType: TipoAcesso.SISTEMA,
	};
	const admin = {
		roles: [SISTEMAS.ADMIN],
		applicationType: TipoAcesso.SISTEMA,
	};

	it('sem exigência → permitido', () => {
		expect(hasRole(usuario)).toBe(true);
	});

	it('exige qualquer uma das roles', () => {
		expect(
			hasRole(usuario, { roles: [SISTEMAS.GRUPOS, SISTEMAS.USUARIOS] }),
		).toBe(true);
		expect(hasRole(usuario, { roles: [SISTEMAS.GRUPOS] })).toBe(false);
	});

	it('admin-sistemas dispensa roles, mas não o tipo de aplicação', () => {
		expect(isPlatformAdmin(admin)).toBe(true);
		expect(hasRole(admin, { roles: [SISTEMAS.CONFIGURACAO] })).toBe(true);
		expect(hasRole(admin, { applicationTypes: [TipoAcesso.CLIENTE] })).toBe(
			false,
		);
		expect(
			hasRole({ roles: [] }, { applicationTypes: [TipoAcesso.SISTEMA] }),
		).toBe(false);
	});
});
