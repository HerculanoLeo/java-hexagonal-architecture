import { z } from 'zod';

import { SISTEMAS } from '@/shared/auth/roles';
import { tipoAcessoDtoSchema } from '@/shared/auth/tipo-acesso';

export const roleSchema = z.object({
	id: z.string(),
	nome: z.string(),
	descricao: z.string().nullish(),
	tipo: tipoAcessoDtoSchema,
});

export type Role = z.infer<typeof roleSchema>;

/** `admin-sistemas` é exclusiva do usuário principal e não pode ser concedida via grupo. */
export function filterAssignableRoles(roles: ReadonlyArray<Role>) {
	return roles.filter((role) => role.nome !== SISTEMAS.ADMIN);
}

export function roleLabel(role: Pick<Role, 'nome' | 'descricao'>) {
	return role.descricao?.trim() || role.nome;
}

/** Rótulo de uma role pelo nome, usando o catálogo quando disponível. */
export function roleLabelByName(nome: string, catalog: ReadonlyArray<Role>) {
	const role = catalog.find((item) => item.nome === nome);
	return role ? roleLabel(role) : nome;
}
