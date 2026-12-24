import type { z } from 'zod';

import { ApiHttpError } from './api-error';
import type { ApiFieldError } from './api-error';

/** Converte issues do Zod em erro no formato SentinelFlow (`errors[{ fieldName, messages }]`). */
export function zodIssuesToApiError(issues: ReadonlyArray<z.core.$ZodIssue>) {
	const byField = new Map<string, Array<string>>();
	for (const issue of issues) {
		const fieldName = issue.path.map(String).join('.');
		const messages = byField.get(fieldName) ?? [];
		messages.push(issue.message);
		byField.set(fieldName, messages);
	}
	const errors: Array<ApiFieldError> = [...byField].map(
		([fieldName, messages]) => ({ fieldName, messages }),
	);
	return new ApiHttpError(400, {
		message: 'there are invalid fields',
		errors,
	});
}

/** Validador de server fn que responde 400 SentinelFlow em vez de erro genérico. */
export function sentinelValidator<TSchema extends z.ZodType>(schema: TSchema) {
	return (input: unknown): z.output<TSchema> => {
		const result = schema.safeParse(input);
		if (!result.success) throw zodIssuesToApiError(result.error.issues);
		return result.data;
	};
}
