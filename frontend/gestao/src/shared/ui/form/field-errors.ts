/** Normaliza erros de campo (strings, issues do Standard Schema, Error) em mensagens únicas. */
export function toErrorMessages(error: unknown): Array<string> {
	if (error === undefined || error === null || error === '') return [];
	if (Array.isArray(error)) return error.flatMap(toErrorMessages);
	if (typeof error === 'string') return error.split('\n').filter(Boolean);
	if (error instanceof Error) return [error.message];
	if (typeof error === 'object' && 'message' in error) {
		return [String(error.message)];
	}
	return [String(error)];
}

export function uniqueErrorMessages(errors: ReadonlyArray<unknown>) {
	return [...new Set(errors.flatMap(toErrorMessages))];
}
