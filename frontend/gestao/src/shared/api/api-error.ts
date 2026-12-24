import { createSerializationAdapter } from '@tanstack/react-router';

/** Item de `errors[]` do SentinelFlow (`ValidatorException`). */
export interface ApiFieldError {
	fieldName: string;
	messages: Array<string>;
}

/**
 * União dos corpos de erro do backend:
 * - SentinelFlow 400: `{ message, timestamp, errors, uid }`
 * - `ServerExceptionResponse`: `{ message, timestamp, uid }`
 * - Bean Validation (ProblemDetail): `{ title, detail, status }`
 */
export interface ApiErrorPayload {
	message?: string;
	timestamp?: string;
	uid?: string;
	errors?: Array<ApiFieldError>;
	title?: string;
	detail?: string;
}

export class ApiHttpError extends Error {
	readonly status: number;
	readonly payload: ApiErrorPayload;

	constructor(status: number, payload: ApiErrorPayload = {}, message?: string) {
		super(message ?? payload.message ?? payload.detail ?? `HTTP ${status}`);
		this.name = 'ApiHttpError';
		this.status = status;
		this.payload = payload;
	}

	get fieldErrors(): Array<ApiFieldError> {
		return this.payload.errors ?? [];
	}

	/** Mensagem amigável: `message` → `detail` → `title`. */
	get userMessage(): string | undefined {
		return this.payload.message ?? this.payload.detail ?? this.payload.title;
	}
}

export function isApiHttpError(error: unknown): error is ApiHttpError {
	return error instanceof ApiHttpError;
}

export function isApiStatus(error: unknown, ...statuses: Array<number>) {
	return isApiHttpError(error) && statuses.includes(error.status);
}

/** Normaliza qualquer JSON de erro do backend para `ApiErrorPayload`. */
export function parseApiErrorPayload(value: unknown): ApiErrorPayload {
	if (!value || typeof value !== 'object') return {};
	const raw = value as Record<string, unknown>;
	const str = (key: string) =>
		typeof raw[key] === 'string' ? raw[key] : undefined;

	const errors = Array.isArray(raw.errors)
		? raw.errors.flatMap((item): Array<ApiFieldError> => {
				if (!item || typeof item !== 'object') return [];
				const { fieldName, messages } = item as Record<string, unknown>;
				if (typeof fieldName !== 'string') return [];
				const list = Array.isArray(messages)
					? messages.filter((m): m is string => typeof m === 'string')
					: [];
				return [{ fieldName, messages: list }];
			})
		: undefined;

	return {
		message: str('message'),
		timestamp: str('timestamp'),
		uid: str('uid'),
		title: str('title'),
		detail: str('detail'),
		...(errors?.length ? { errors } : {}),
	};
}

/** Faz `ApiHttpError` atravessar a fronteira server fn → cliente como instância real. */
export const apiHttpErrorAdapter = createSerializationAdapter({
	key: 'api-http-error',
	test: (value) => value instanceof ApiHttpError,
	toSerializable: (error) => ({
		status: error.status,
		payload: error.payload,
		message: error.message,
	}),
	fromSerializable: ({ status, payload, message }) =>
		new ApiHttpError(status, payload, message),
});
