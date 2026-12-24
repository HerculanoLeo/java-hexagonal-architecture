import { z } from 'zod';

import type { ValueOf } from '@/shared/lib/types';

/** Espelha `TipoAcesso` do backend (valor curto usado em claims, filtros e respostas). */
export const TipoAcesso = {
	SISTEMA: 'ST',
	CLIENTE: 'CL',
	ANONIMO: 'AN',
} as const;
export type TipoAcesso = ValueOf<typeof TipoAcesso>;

export const tipoAcessoSchema = z.enum(TipoAcesso);

export const TIPO_ACESSO_LABEL: Record<TipoAcesso, string> = {
	[TipoAcesso.SISTEMA]: 'Sistema',
	[TipoAcesso.CLIENTE]: 'Cliente',
	[TipoAcesso.ANONIMO]: 'Anônimo',
};

/** Nome da constante Java (`USUARIO_SISTEMA`), às vezes serializado no lugar do valor. */
const TIPO_ACESSO_BY_BACKEND_NAME: Record<string, TipoAcesso> = {
	USUARIO_SISTEMA: TipoAcesso.SISTEMA,
	CLIENTE_SISTEMA: TipoAcesso.CLIENTE,
	ANONYMOUS: TipoAcesso.ANONIMO,
};

/** Normaliza valor curto ou nome Java; desconhecido → `undefined`. */
export function parseTipoAcesso(
	value: string | null | undefined,
): TipoAcesso | undefined {
	if (!value) return undefined;
	const parsed = tipoAcessoSchema.safeParse(value);
	return parsed.success ? parsed.data : TIPO_ACESSO_BY_BACKEND_NAME[value];
}

/** Campo opcional de DTO do backend (aceita valor curto ou nome Java). */
export const tipoAcessoDtoSchema = z
	.string()
	.nullish()
	.transform((value) => parseTipoAcesso(value))
	.optional();
