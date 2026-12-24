/**
 * Aceita apenas caminhos relativos da própria origem (evita open redirect).
 * Rejeita `//host`, `/\host`, esquemas e caracteres de controle.
 */
export function sanitizeRedirect(value: unknown, fallback = '/'): string {
	if (typeof value !== 'string') return fallback;
	const candidate = value.trim();
	if (!candidate.startsWith('/')) return fallback;
	if (candidate.startsWith('//') || candidate.startsWith('/\\'))
		return fallback;
	// eslint-disable-next-line no-control-regex
	if (/[\u0000-\u001f\u007f]/.test(candidate)) return fallback;
	if (candidate.startsWith('/api/auth/')) return fallback;
	try {
		const url = new URL(candidate, 'http://local.invalid');
		if (url.origin !== 'http://local.invalid') return fallback;
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return fallback;
	}
}
