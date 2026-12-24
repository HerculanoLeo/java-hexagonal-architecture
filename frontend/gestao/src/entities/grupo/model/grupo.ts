import { z } from 'zod';

import { tipoAcessoDtoSchema } from '@/shared/auth/tipo-acesso';
import type { ValueOf } from '@/shared/lib/types';
import {
	optionalSearchText,
	pageSearchSchema,
	sortOrderSchema,
} from '@/shared/model/list-search';

export const grupoSchema = z.object({
	id: z.string(),
	nome: z.string(),
	roles: z
		.array(z.string())
		.nullish()
		.transform((roles) => roles ?? []),
	tipo: tipoAcessoDtoSchema,
});

export type Grupo = z.infer<typeof grupoSchema>;

export const GrupoSortKey = {
	NOME: 'nome',
} as const;
export type GrupoSortKey = ValueOf<typeof GrupoSortKey>;

/** Search params da lista (URL). */
export const grupoSearchSchema = z.object({
	nome: optionalSearchText,
	page: pageSearchSchema,
	sort: z.enum(GrupoSortKey).optional().catch(undefined),
	order: sortOrderSchema.optional().catch(undefined),
});

export type GrupoSearch = z.infer<typeof grupoSearchSchema>;

export const grupoFilterSchema = z.object({
	nome: z.string().optional(),
});

export type GrupoFilter = z.infer<typeof grupoFilterSchema>;

export function toGrupoFilter(search: GrupoSearch): GrupoFilter {
	return { nome: search.nome };
}

/** Espelha `GrupoSistemaRegister/UpdateValidator` + permissões obrigatórias. */
export const grupoFormSchema = z.object({
	nome: z
		.string()
		.trim()
		.min(1, 'nome é obrigatório')
		.min(2, 'nome deve ter ao menos 2 caracteres'),
	roles: z.array(z.string()).min(1, 'Selecione ao menos uma permissão.'),
});

export type GrupoFormValues = z.input<typeof grupoFormSchema>;
export type GrupoInput = z.output<typeof grupoFormSchema>;

export const grupoUpdateSchema = z.object({
	id: z.string().min(1),
	data: grupoFormSchema,
});
