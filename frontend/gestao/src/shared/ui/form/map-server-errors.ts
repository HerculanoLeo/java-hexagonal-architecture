import { isApiHttpError } from '@/shared/api/api-error';
import { appToast } from '@/shared/lib/toast';

/** Subconjunto do FormApi usado no mapeamento (facilita teste). */
export interface ServerErrorTarget {
	fieldInfo: object;
	setFieldMeta: (field: never, updater: never) => void;
}

export interface MapServerErrorsOptions {
	/** Nome do campo no backend → nome no form, quando divergirem. */
	fieldMap?: Record<string, string>;
}

export const INVALID_FORM_MESSAGE = 'Há dados incorretos no formulário.';
export const OPERATION_FAILED_MESSAGE = 'Não foi possível concluir a operação';

type MetaWithErrorMap = {
	errorMap?: Record<string, unknown>;
	errorSourceMap?: Record<string, unknown>;
};

/**
 * Converte o erro de uma mutation em feedback de formulário (padrão SentinelFlow):
 * - `errors[]` → `errorMap.onServer` do campo + toast de atenção
 * - campo desconhecido / 400 sem `errors` → toast de atenção
 * - demais → toast de falha com `uid` para suporte
 */
export function mapServerErrors(
	error: unknown,
	formApi: ServerErrorTarget | undefined,
	{ fieldMap = {} }: MapServerErrorsOptions = {},
) {
	if (!isApiHttpError(error)) {
		appToast.falha({
			title: OPERATION_FAILED_MESSAGE,
			description: error instanceof Error ? error.message : 'Tente novamente.',
		});
		return;
	}

	const orphanMessages: Array<string> = [];
	let mapped = 0;

	for (const { fieldName, messages } of error.fieldErrors) {
		const field = fieldMap[fieldName] ?? fieldName;
		const message = messages.join('\n') || 'Valor inválido.';
		if (formApi && field in formApi.fieldInfo) {
			formApi.setFieldMeta(
				field as never,
				((meta: MetaWithErrorMap) => ({
					...meta,
					errorMap: { ...meta.errorMap, onServer: message },
					errorSourceMap: { ...meta.errorSourceMap, onServer: 'form' },
				})) as never,
			);
			mapped++;
		} else {
			orphanMessages.push(message);
		}
	}

	if (mapped > 0 || orphanMessages.length > 0) {
		appToast.atencao({
			title: INVALID_FORM_MESSAGE,
			description: orphanMessages.length
				? orphanMessages.join('\n')
				: undefined,
		});
		return;
	}

	if (error.status === 400 || error.status === 422) {
		appToast.atencao(error.userMessage ?? INVALID_FORM_MESSAGE);
		return;
	}

	const uid = error.payload.uid;
	appToast.falha({
		title: OPERATION_FAILED_MESSAGE,
		description: [error.userMessage, uid && `Código: ${uid}`]
			.filter(Boolean)
			.join(' — '),
	});
}

/** Remove o erro do servidor de um campo (chamado ao editar). */
export function clearServerError(meta: MetaWithErrorMap): MetaWithErrorMap {
	if (!meta.errorMap?.onServer) return meta;
	const { onServer: _e, ...errorMap } = meta.errorMap;
	const { onServer: _s, ...errorSourceMap } = meta.errorSourceMap ?? {};
	return { ...meta, errorMap, errorSourceMap };
}
