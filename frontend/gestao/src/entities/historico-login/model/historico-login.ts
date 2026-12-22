import { z } from 'zod';

import {
	TIPO_ACESSO_LABEL,
	TipoAcesso,
	parseTipoAcesso,
} from '@/shared/auth/tipo-acesso';
import type { ValueOf } from '@/shared/lib/types';
import {
	optionalSearchText,
	pageSearchSchema,
	sortOrderSchema,
} from '@/shared/model/list-search';

export const historicoLoginSchema = z.object({
	id: z.string(),
	identityId: z.string(),
	usuarioId: z.string().nullish(),
	tipo: z.string(),
	relacionadoId: z.string().nullish(),
	email: z.string().nullish(),
	nome: z.string().nullish(),
	ip: z.string().nullish(),
	userAgent: z.string().nullish(),
	sucesso: z.boolean(),
	dataEvento: z.string(),
	sessaoBffId: z.string().nullish(),
});

export type HistoricoLogin = z.infer<typeof historicoLoginSchema>;

/** Tipos filtráveis no histórico (login anônimo não é registrado). */
export const TIPO_LOGIN_FILTRO = [TipoAcesso.SISTEMA, TipoAcesso.CLIENTE] as const;
export type TipoLoginFiltro = (typeof TIPO_LOGIN_FILTRO)[number];

const tipoLoginFiltroSchema = z.enum(TIPO_LOGIN_FILTRO);

export const TIPO_LOGIN_OPTIONS = TIPO_LOGIN_FILTRO.map((value) => ({
	value,
	label: TIPO_ACESSO_LABEL[value],
}));

export function parseTipoLoginFiltro(value: unknown): TipoLoginFiltro | undefined {
	const parsed = tipoLoginFiltroSchema.safeParse(value);
	return parsed.success ? parsed.data : undefined;
}

/** Aceita valor curto (`ST`) ou nome Java (`USUARIO_SISTEMA`); desconhecido é exibido como veio. */
export function tipoLoginLabel(tipo: string) {
	const parsed = parseTipoAcesso(tipo);
	return parsed ? TIPO_ACESSO_LABEL[parsed] : tipo;
}

export const HistoricoLoginSortKey = {
	DATA_EVENTO: 'dataEvento',
	NOME: 'nome',
} as const;
export type HistoricoLoginSortKey = ValueOf<typeof HistoricoLoginSortKey>;

const isoDay = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/)
	.optional()
	.catch(undefined);

/** Search params da página (URL). */
export const historicoLoginSearchSchema = z.object({
	de: isoDay,
	ate: isoDay,
	email: optionalSearchText,
	tipo: tipoLoginFiltroSchema.optional().catch(undefined),
	relacionadoId: optionalSearchText,
	page: pageSearchSchema,
	sort: z.enum(HistoricoLoginSortKey).optional().catch(undefined),
	order: sortOrderSchema.optional().catch(undefined),
});

export type HistoricoLoginSearch = z.infer<typeof historicoLoginSearchSchema>;

/** Filtros enviados ao backend (a conversão de data acontece no servidor, no fuso do app). */
export const historicoLoginFilterSchema = z.object({
	de: isoDay,
	ate: isoDay,
	email: z.string().optional(),
	tipo: tipoLoginFiltroSchema.optional(),
	relacionadoId: z.string().optional(),
});

export type HistoricoLoginFilter = z.infer<typeof historicoLoginFilterSchema>;

export function toHistoricoLoginFilter(
	search: HistoricoLoginSearch,
): HistoricoLoginFilter {
	return {
		de: search.de,
		ate: search.ate,
		email: search.email,
		tipo: search.tipo,
		relacionadoId: search.relacionadoId,
	};
}
