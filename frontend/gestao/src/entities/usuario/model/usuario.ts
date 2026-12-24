import { z } from 'zod';

import type { ValueOf } from '@/shared/lib/types';
import {
	optionalSearchText,
	pageSearchSchema,
	sortOrderSchema,
} from '@/shared/model/list-search';
import { statusSchema } from '@/shared/model/status';

export const usuarioGrupoSchema = z.object({
	id: z.string(),
	nome: z.string(),
});

export type UsuarioGrupo = z.infer<typeof usuarioGrupoSchema>;

export const usuarioSchema = z.object({
	id: z.string(),
	email: z.string(),
	/** Sincronizado com a client role `admin` no IdP. */
	main: z
		.boolean()
		.nullish()
		.transform((main) => main ?? false),
	nome: z.string(),
	status: statusSchema,
	grupo: usuarioGrupoSchema.nullish(),
});

export type Usuario = z.infer<typeof usuarioSchema>;

/** Usuário + grupo atual (`GET /{id}/grupo`, 404 → `null`). */
export interface UsuarioDetalhe extends Usuario {
	grupoAtual: UsuarioGrupo | null;
}

export const UsuarioSortKey = {
	NOME: 'nome',
	STATUS: 'status',
} as const;
export type UsuarioSortKey = ValueOf<typeof UsuarioSortKey>;

/** Search params da lista (URL). */
export const usuarioSearchSchema = z.object({
	nome: optionalSearchText,
	email: optionalSearchText,
	status: statusSchema.optional().catch(undefined),
	page: pageSearchSchema,
	sort: z.enum(UsuarioSortKey).optional().catch(undefined),
	order: sortOrderSchema.optional().catch(undefined),
});

export type UsuarioSearch = z.infer<typeof usuarioSearchSchema>;

export const usuarioFilterSchema = z.object({
	nome: z.string().optional(),
	email: z.string().optional(),
	status: statusSchema.optional(),
});

export type UsuarioFilter = z.infer<typeof usuarioFilterSchema>;

export function toUsuarioFilter(search: UsuarioSearch): UsuarioFilter {
	return { nome: search.nome, email: search.email, status: search.status };
}

/** Valor sentinela do select "Sem grupo" (Radix Select não aceita value vazio). */
export const USUARIO_SEM_GRUPO_VALUE = '__none__';

export function normalizeGrupoId(grupoId: string | undefined) {
	const trimmed = grupoId?.trim() ?? '';
	return trimmed === USUARIO_SEM_GRUPO_VALUE ? '' : trimmed;
}

/** Valor inicial do select de grupo: sem grupo só é opção válida para o principal. */
export function grupoIdFormValue(
	grupoId: string | undefined | null,
	main: boolean,
) {
	const trimmed = grupoId?.trim();
	if (trimmed) return trimmed;
	return main ? USUARIO_SEM_GRUPO_VALUE : '';
}

const nomeSchema = z
	.string()
	.trim()
	.min(1, 'nome é obrigatório')
	.min(2, 'nome deve ter ao menos 2 caracteres');

const emailSchema = z
	.string()
	.trim()
	.toLowerCase()
	.min(1, 'e-mail é obrigatório')
	.pipe(z.email('e-mail inválido'));

function requireGrupoUnlessMain(
	data: { main: boolean; grupoId?: string },
	ctx: z.RefinementCtx,
) {
	if (!data.main && !normalizeGrupoId(data.grupoId)) {
		ctx.addIssue({
			code: 'custom',
			message: 'grupo é obrigatório',
			path: ['grupoId'],
		});
	}
}

/** Formulário de cadastro (espelha `UsuarioSistemaRegisterValidator`). */
export const usuarioCreateFormSchema = z
	.object({
		nome: nomeSchema,
		email: emailSchema,
		grupoId: z.string(),
		senha: z.string(),
		main: z.boolean(),
	})
	.superRefine(requireGrupoUnlessMain);

export type UsuarioCreateFormValues = z.input<typeof usuarioCreateFormSchema>;

/** Payload de cadastro: grupo/senha ausentes quando vazios (senha vazia → e-mail de primeiro acesso). */
export const usuarioCreateSchema = z
	.object({
		nome: nomeSchema,
		email: emailSchema,
		grupoId: z.string().trim().min(1).optional(),
		senha: z.string().min(1).optional(),
		main: z.boolean(),
	})
	.superRefine(requireGrupoUnlessMain);

export type UsuarioCreateInput = z.output<typeof usuarioCreateSchema>;

export function toUsuarioCreateInput(
	values: UsuarioCreateFormValues,
): UsuarioCreateInput {
	const grupoId = normalizeGrupoId(values.grupoId);
	const senha = values.senha.trim();
	return {
		nome: values.nome.trim(),
		email: values.email.trim().toLowerCase(),
		main: values.main,
		...(grupoId ? { grupoId } : {}),
		...(senha ? { senha } : {}),
	};
}

/** Formulário de edição (espelha `UsuarioSistemaUpdateValidator`). */
export const usuarioUpdateFormSchema = z
	.object({
		nome: nomeSchema,
		grupoId: z.string(),
		main: z.boolean(),
	})
	.superRefine(requireGrupoUnlessMain);

export type UsuarioUpdateFormValues = z.input<typeof usuarioUpdateFormSchema>;

/** `grupoId: ""` remove os grupos do usuário no IdP (só permitido para o principal). */
export const usuarioUpdateSchema = z
	.object({
		nome: nomeSchema,
		grupoId: z.string().trim().optional(),
		main: z.boolean(),
	})
	.superRefine(requireGrupoUnlessMain);

export type UsuarioUpdateInput = z.output<typeof usuarioUpdateSchema>;

export function toUsuarioUpdateInput(
	values: UsuarioUpdateFormValues,
): UsuarioUpdateInput {
	const grupoId = normalizeGrupoId(values.grupoId);
	return {
		nome: values.nome.trim(),
		main: values.main,
		...(grupoId || values.main ? { grupoId } : {}),
	};
}

export const usuarioUpdateRequestSchema = z.object({
	id: z.string().min(1),
	data: usuarioUpdateSchema,
});
