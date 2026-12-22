import type { ValueOf } from '@/shared/lib/types';

import type { TipoAcesso } from './tipo-acesso';

/** Roles do realm usadas pelo app (`docs/frontend/gestao/funcionalidades.md`). */
export const SISTEMAS = {
	ADMIN: 'admin-sistemas',
	USUARIOS: 'usuarios-sistemas',
	GRUPOS: 'grupos-sistemas',
	SEGURANCA_USUARIOS_ONLINE: 'seguranca-usuarios-ativos-sistemas',
	SEGURANCA_HISTORICO_LOGINS: 'seguranca-historico-login-sistemas',
	CONFIGURACAO: 'configuracao-sistemas',
	NOTIFICACAO: 'notificacao-sistemas',
} as const;

export type SistemaRole = ValueOf<typeof SISTEMAS>;

export interface RoleSubject {
	roles: ReadonlyArray<string>;
	applicationType?: TipoAcesso | null;
}

export interface RoleRequirement {
	roles?: ReadonlyArray<string>;
	applicationTypes?: ReadonlyArray<TipoAcesso>;
}

export function isPlatformAdmin(subject: RoleSubject) {
	return subject.roles.includes(SISTEMAS.ADMIN);
}

/**
 * `true` quando o tipo de aplicação confere (se exigido) e o usuário tem
 * qualquer uma das roles exigidas. `admin-sistemas` dispensa a checagem de roles.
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
