import type {Span, TextMapGetter} from '@opentelemetry/api';
import {context, propagation, ROOT_CONTEXT, SpanKind, SpanStatusCode, trace,} from '@opentelemetry/api';
import {isNotFound, isRedirect} from '@tanstack/react-router';
import {createMiddleware} from '@tanstack/react-start';
import {setResponseHeader} from '@tanstack/react-start/server';

import {isApiHttpError} from '@/shared/api/api-error';

import {REQUEST_ID_HEADER, resolveRequestId, runWithLogContext,} from './log-context.server';
import {maskPath} from './log-mask.server';
import {getLogger} from './logger.server';
import {normalizeRoute, recordHttpServerRequest, TELEMETRY_SCOPE,} from './telemetry.server';

const headersGetter: TextMapGetter<Headers> = {
	keys: (headers) => [...headers.keys()],
	get: (headers, key) => headers.get(key) ?? undefined,
};

function elapsedMs(start: number) {
	return Math.round(performance.now() - start);
}

function isControlFlow(error: unknown) {
	return error instanceof Response || isRedirect(error) || isNotFound(error);
}

function controlFlowStatus(error: unknown) {
	if (error instanceof Response) return error.status;
	return isNotFound(error) ? 404 : 307;
}

function failSpan(span: Span, error: unknown) {
	span.recordException(error instanceof Error ? error : String(error));
	span.setStatus({ code: SpanStatusCode.ERROR });
}

/**
 * Borda de toda requisição (SSR, server routes, server fns): `uid` no AsyncLocalStorage,
 * `X-Request-Id` na resposta, span SERVER (continua o `traceparent` recebido), métrica
 * `http.server.requests` e log de método/rota/status/duração. Query string nunca é registrada.
 *
 * Server fns (`/_serverFn/<hash>`): span nomeado pela fn real; sem métrica HTTP (uri opaca) e
 * sucesso só em DEBUG — o desfecho com nome da fn fica no `serverFnLogMiddleware`.
 */
export const requestLogMiddleware = createMiddleware().server(
	({ next, request, pathname, handlerType, serverFnMeta }) => {
		const uid = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
		const route = normalizeRoute(pathname);
		const isServerFn = handlerType === 'serverFn';
		const fnName = serverFnMeta?.name;
		const parent = propagation.extract(
			ROOT_CONTEXT,
			request.headers,
			headersGetter,
		);
		return runWithLogContext({ uid }, () =>
			context.with(parent, () =>
				trace.getTracer(TELEMETRY_SCOPE).startActiveSpan(
					fnName
						? `${request.method} serverfn ${fnName}`
						: `${request.method} ${route}`,
					{
						kind: SpanKind.SERVER,
						attributes: {
							'http.request.method': request.method,
							'http.route': route,
							'url.path': maskPath(pathname),
							'tanstack.handler': handlerType,
							uid,
							...(fnName && { 'code.function.name': fnName }),
						},
					},
					async (span) => {
						const start = performance.now();
						const edge = fnName
							? `http ${handlerType} metodo=${request.method} fn=${fnName}`
							: `http ${handlerType} metodo=${request.method} rota=${pathname}`;
						const finish = (status: number, exception?: string) => {
							const durationMs = elapsedMs(start);
							span.setAttribute('http.response.status_code', status);
							if (!isServerFn) {
								recordHttpServerRequest({
									method: request.method,
									route,
									status,
									durationMs,
									exception,
								});
							}
							return durationMs;
						};
						setResponseHeader(REQUEST_ID_HEADER, uid);
						try {
							const result = await next();
							const { status } = result.response;
							const durationMs = finish(status);
							const message = `${edge} status=${status} duracaoMs=${durationMs}`;
							if (status >= 500) {
								span.setStatus({ code: SpanStatusCode.ERROR });
								getLogger().warn(message);
							} else if (isServerFn) {
								getLogger().debug(message);
							} else {
								getLogger().info(message);
							}
							return result;
						} catch (error) {
							if (isControlFlow(error)) {
								finish(controlFlowStatus(error));
							} else {
								failSpan(span, error);
								const durationMs = finish(
									500,
									error instanceof Error ? error.name : 'Error',
								);
								getLogger().error(
									{ err: error },
									`${edge} resultado=erro duracaoMs=${durationMs}`,
								);
							}
							throw error;
						} finally {
							span.end();
						}
					},
				),
			),
		);
	},
);

/**
 * Borda de server function: span INTERNAL + desfecho. `ApiHttpError` (erro esperado/integração) → warn;
 * qualquer outra exceção → error com `err`. Redirect/notFound seguem sem log.
 */
export const serverFnLogMiddleware = createMiddleware({
	type: 'function',
}).server(({ next, serverFnMeta }) =>
	trace.getTracer(TELEMETRY_SCOPE).startActiveSpan(
		`serverfn ${serverFnMeta.name}`,
		{
			kind: SpanKind.INTERNAL,
			attributes: {
				'code.function.name': serverFnMeta.name,
				'code.file.path': serverFnMeta.filename,
			},
		},
		async (span) => {
			const start = performance.now();
			const edge = `serverfn ${serverFnMeta.name} arquivo=${serverFnMeta.filename}`;
			try {
				const result = await next();
				getLogger().debug(`${edge} resultado=ok duracaoMs=${elapsedMs(start)}`);
				return result;
			} catch (error) {
				if (isApiHttpError(error)) {
					span.setAttribute('http.response.status_code', error.status);
					if (error.status >= 500) {
						span.setStatus({ code: SpanStatusCode.ERROR });
					}
					getLogger().warn(
						`${edge} resultado=erro status=${error.status} duracaoMs=${elapsedMs(start)}`,
					);
				} else if (!isControlFlow(error)) {
					failSpan(span, error);
					getLogger().error(
						{ err: error },
						`${edge} resultado=erro duracaoMs=${elapsedMs(start)}`,
					);
				}
				throw error;
			} finally {
				span.end();
			}
		},
	),
);
