import type { TipoAcesso } from './tipo-acesso';

/** Usuário autenticado exposto ao app (nunca contém tokens). */
export interface Viewer {
	sessionId: string;
	subject: string;
	name: string;
	email: string | null;
	roles: Array<string>;
	applicationType: TipoAcesso | null;
}
