/**
 * Mascara identificadores em logs INFO (prefixo + sufixo; miolo em asterisco).
 * Espelha `IdentificadorLog.mascarar` do backend — usar no par INFO mascarado / DEBUG aberto.
 */
export function maskIdentifier(value: string | null | undefined): string {
	if (value === null || value === undefined || value.trim() === '') {
		return '-';
	}
	const text = value.trim();
	if (text.length <= 4) return '*'.repeat(text.length);
	const start = Math.min(3, text.length - 3);
	const end = 2;
	return (
		text.slice(0, start) +
		'*'.repeat(text.length - start - end) +
		text.slice(text.length - end)
	);
}

/** Contraparte aberta de `maskIdentifier` (DEBUG): mesmo tratamento de blank/null. */
export function openIdentifier(value: string | null | undefined): string {
	const text = value?.trim();
	return text ? text : '-';
}

/** Aplica `format` aos segmentos de path com cara de identificador (dígitos ou `@`): `/usuario/0195…` → `/usuario/019*…*ab`. */
export function maskPath(
	path: string,
	format: (value: string) => string = maskIdentifier,
): string {
	return path
		.split('/')
		.map((segment) => (/[\d@]/.test(segment) ? format(segment) : segment))
		.join('/');
}
