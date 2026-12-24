import type { ValueOf } from '@/shared/lib/types';

import type { TipoAcesso } from './tipo-acesso';

/**
 * Client roles do client de audiência do sistema (`resource_access.starter.roles`) usadas pelo app
 * (`docs/frontend/gestao/funcionalidades.md`).
 */
export const ROLES = {
	ADMIN: 'admin',
	USUARIOS: 'usuarios',
	GRUPOS: 'grupos',
	SEGURANCA_USUARIOS_ONLINE: 'seguranca-usuarios-ativos',
	SEGURANCA_HISTORICO_LOGINS: 'seguranca-historico-login',
	CONFIGURACAO: 'configuracao',
	NOTIFICACAO: 'notificacao',
} as const;

export type AppRole = ValueOf<typeof ROLES>;

export interface RoleSubject {
	roles: ReadonlyArray<string>;
	applicationType?: TipoAcesso | null;
}

export interface RoleRequirement {
	roles?: ReadonlyArray<string>;
	applicationTypes?: ReadonlyArray<TipoAcesso>;
}

export function isPlatformAdmin(subject: RoleSubject) {
	return subject.roles.includes(ROLES.ADMIN);
}

/**
 * `true` quando o tipo de aplicação confere (se exigido) e o usuário tem
 * qualquer uma das roles exigidas. `admin` dispensa a checagem de roles.
 */
export function hasRole(
	subject: RoleSubject,
	{ roles, applicationTypes }: RoleRequirement = {},
) {
	if (applicationTypes?.length) {
		if (!subject.applicationType) return false;
		if (!applicationTypes.includes(subject.applicationType)) return false;
	}
	if (!roles?.length) return true;
	if (isPlatformAdmin(subject)) return true;
	return roles.some((role) => subject.roles.includes(role));
}
