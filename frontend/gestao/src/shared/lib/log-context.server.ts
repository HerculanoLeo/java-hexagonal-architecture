import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

/** Equivalente ao MDC do backend: `uid` correlaciona o processo; `usuario` entra quando a sessão é resolvida. */
export interface LogContext {
	uid: string;
	usuario?: string;
}

export const REQUEST_ID_HEADER = 'X-Request-Id';

const REQUEST_ID_PATTERN = /^[\w.:-]{1,128}$/;

const storage = new AsyncLocalStorage<LogContext>();

export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
	return storage.run({ ...context }, fn);
}

export function getLogContext(): LogContext | undefined {
	return storage.getStore();
}

/** Atualiza o `usuario` do request corrente (no-op fora de contexto). */
export function setLogUsuario(usuario: string | null | undefined) {
	const store = storage.getStore();
	if (!store) return;
	const value = usuario?.trim();
	if (value) store.usuario = value;
	else delete store.usuario;
}

/** Reaproveita o `X-Request-Id` recebido quando é seguro para log/header; senão gera um UUID. */
export function resolveRequestId(header: string | null | undefined): string {
	const value = header?.trim();
	return value && REQUEST_ID_PATTERN.test(value) ? value : randomUUID();
}
