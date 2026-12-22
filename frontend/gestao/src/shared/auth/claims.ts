export type TokenClaims = Record<string, unknown>;

export const APPLICATION_TYPE_CLAIM = 'application.type';

/** Decodifica o payload de um JWT sem verificar assinatura (token obtido via back-channel). */
export function decodeJwtPayload(token: string | null | undefined) {
	if (!token) return undefined;
	const payload = token.split('.')[1];
	if (!payload) return undefined;
	try {
		const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
		const json = new TextDecoder().decode(
			Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)),
		);
		const parsed: unknown = JSON.parse(json);
		return parsed && typeof parsed === 'object'
			? (parsed as TokenClaims)
			: undefined;
	} catch {
		return undefined;
	}
}

export function readClaimPath(claims: TokenClaims | undefined, path: string) {
	let current: unknown = claims;
	for (const key of path.split('.')) {
		if (!current || typeof current !== 'object') return undefined;
		current = (current as Record<string, unknown>)[key];
	}
	return current;
}

export function parseClaimPaths(value: string) {
	return value
		.split(',')
		.map((path) => path.trim())
		.filter(Boolean);
}

/** Une as roles encontradas em cada path (`realm_access.roles`, `groups`, `resource_access.app.roles`...). */
export function extractRoles(
	claims: TokenClaims | undefined,
	paths: ReadonlyArray<string>,
) {
	const roles = new Set<string>();
	for (const path of paths) {
		const value = readClaimPath(claims, path);
		const list = Array.isArray(value) ? value : [value];
		for (const item of list) {
			if (typeof item !== 'string') continue;
			// Grupos do Keycloak podem vir como path completo ("/grupo").
			const role = item.trim().replace(/^\/+/, '');
			if (role) roles.add(role);
		}
	}
	return [...roles];
}

export function extractString(claims: TokenClaims | undefined, path: string) {
	const value = readClaimPath(claims, path);
	return typeof value === 'string' && value.trim() ? value : undefined;
}
