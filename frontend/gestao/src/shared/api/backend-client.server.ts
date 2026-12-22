import { ApiHttpError, parseApiErrorPayload } from './api-error';
import { getServerEnv } from '@/shared/config/env.server';

export type QueryValue =
	| string
	| number
	| boolean
	| Date
	| null
	| undefined
	| Array<string | number | boolean | Date>;

export interface BackendRequest {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	params?: Record<string, QueryValue>;
	body?: unknown;
	signal?: AbortSignal;
}

const UNAVAILABLE_MESSAGE =
	'Não foi possível conectar ao serviço de cadastros.';

function serializeParam(value: string | number | boolean | Date) {
	return value instanceof Date ? value.toISOString() : String(value).trim();
}

export function buildBackendUrl(
	baseUrl: string,
	path: string,
	params?: Record<string, QueryValue>,
) {
	const url = new URL(
		`${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`,
	);
	for (const [key, raw] of Object.entries(params ?? {})) {
		const values = Array.isArray(raw) ? raw : [raw];
		for (const value of values) {
			if (value === null || value === undefined) continue;
			const serialized = serializeParam(value);
			if (serialized !== '') url.searchParams.append(key, serialized);
		}
	}
	return url;
}

async function readJson(response: Response): Promise<unknown> {
	const text = await response.text();
	if (!text) return undefined;
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

/**
 * Cliente HTTP do backend Java (`BACKEND_URL`), autenticado com o access token da sessão.
 * Erros viram `ApiHttpError` (falha de rede → 503, sem token → 401).
 */
export async function backendFetch<T>(
	accessToken: string | undefined,
	path: string,
	{ method = 'GET', params, body, signal }: BackendRequest = {},
): Promise<T> {
	if (!accessToken) {
		throw new ApiHttpError(401, { message: 'Sessão expirada.' });
	}

	const headers = new Headers({
		Accept: 'application/json',
		Authorization: `Bearer ${accessToken}`,
	});
	const hasBody = body !== undefined && body !== null;
	if (hasBody) headers.set('Content-Type', 'application/json');

	let response: Response;
	try {
		response = await fetch(
			buildBackendUrl(getServerEnv().BACKEND_URL, path, params),
			{
				method,
				headers,
				body: hasBody ? JSON.stringify(body) : undefined,
				signal,
			},
		);
	} catch (error) {
		if (signal?.aborted) throw error;
		throw new ApiHttpError(503, { message: UNAVAILABLE_MESSAGE });
	}

	if (!response.ok) {
		throw new ApiHttpError(
			response.status,
			parseApiErrorPayload(await readJson(response)),
		);
	}

	if (response.status === 202 || response.status === 204) {
		return undefined as T;
	}
	return (await readJson(response)) as T;
}

/** Atalho com o token já resolvido (uso: `const api = backend(context.auth.accessToken)`). */
export function backend(accessToken: string | undefined) {
	return {
		get: <T>(path: string, params?: Record<string, QueryValue>) =>
			backendFetch<T>(accessToken, path, { params }),
		post: <T>(path: string, body?: unknown) =>
			backendFetch<T>(accessToken, path, { method: 'POST', body }),
		put: <T>(path: string, body?: unknown) =>
			backendFetch<T>(accessToken, path, { method: 'PUT', body }),
		delete: <T>(path: string, body?: unknown) =>
			backendFetch<T>(accessToken, path, { method: 'DELETE', body }),
	};
}

export type BackendClient = ReturnType<typeof backend>;
