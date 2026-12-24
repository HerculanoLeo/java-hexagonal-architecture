import {createRequire} from 'node:module';

import {context, isSpanContextValid, trace} from '@opentelemetry/api';
import type {DestinationStream, Level, Logger, LoggerOptions} from 'pino';
import pino from 'pino';

import {getServerEnv, resolveLogLevel, resolveLogPretty,} from '@/shared/config/env.server';

import {getLogContext} from './log-context.server';
import {maskIdentifier, openIdentifier} from './log-mask.server';
import {createOtelLogStream} from './otel-log-stream.server';
import type {ServiceResource} from './service-resource.server';
import {resolveServiceResource} from './service-resource.server';

export type { Logger };

/** Instrumentation scope dos LogRecords OTel (o serviço vem do resource). */
const LOG_SCOPE = 'gestao-bff';

/** `SeverityNumber` do OpenTelemetry Logs Data Model. */
const OTEL_SEVERITY_NUMBER: Record<string, number> = {
	trace: 1,
	debug: 5,
	info: 9,
	warn: 13,
	error: 17,
	fatal: 21,
};

const SENSITIVE_KEYS = [
	'authorization',
	'Authorization',
	'cookie',
	'Cookie',
	'set-cookie',
	'password',
	'secret',
	'token',
	'access_token',
	'accessToken',
	'refresh_token',
	'refreshToken',
	'id_token',
	'idToken',
	'client_secret',
];

function pathKey(key: string) {
	return /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `["${key}"]`;
}

/** Chave sensível na raiz, em qualquer objeto de 1º/2º nível e em `req/res.headers`. */
export const REDACT_PATHS = SENSITIVE_KEYS.flatMap((key) => {
	const suffix = pathKey(key);
	return [
		suffix.startsWith('.') ? key : suffix,
		`*${suffix}`,
		`*.*${suffix}`,
		`req.headers${suffix}`,
		`res.headers${suffix}`,
	];
});

export const REDACTED = '[REDACTED]';

/** Campos de correlação: `uid`/`usuario` (AsyncLocalStorage) + `trace_id`/`span_id`/`trace_flags` (span OTel ativo). */
function correlationFields() {
	const fields: Record<string, string> = {};
	const logContext = getLogContext();
	if (logContext) {
		fields.uid = logContext.uid;
		if (logContext.usuario) fields.usuario = logContext.usuario;
	}
	const span = trace.getSpanContext(context.active());
	if (span && isSpanContextValid(span)) {
		fields.trace_id = span.traceId;
		fields.span_id = span.spanId;
		fields.trace_flags = span.traceFlags.toString(16).padStart(2, '0');
	}
	return fields;
}

/** Caminho absoluto: o pino não acha `pino-pretty` sozinho sob o module runner do Vite (pnpm estrito). */
function resolvePrettyTarget() {
	try {
		return createRequire(import.meta.url).resolve('pino-pretty');
	} catch {
		return undefined;
	}
}

export interface CreateLoggerOptions {
	level: Level | 'silent';
	/** Atributos de serviço (`resolveServiceResource`) — campos-base de toda linha. */
	resource: ServiceResource;
	pretty?: boolean;
	/** Reemite cada linha como LogRecord OTel (push OTLP) além do stdout. */
	otlp?: boolean;
	destination?: DestinationStream;
}

/**
 * Console de dev no estilo do Logback (Spring Boot): uma linha por log, colorida, sem os campos
 * de OTel/resource repetidos. Só afeta o stdout — o stream OTLP recebe o JSON cru.
 */
export const PRETTY_OPTIONS = {
	colorize: true,
	singleLine: true,
	translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
	// Chaves planas. `service.*` não entra aqui: pino-pretty só remove chaves aninhadas,
	// por isso o resource sai do `base` em modo pretty (ver `createLogger`).
	ignore: 'pid,hostname,severityText,severityNumber,trace_flags,span_id',
	messageFormat: '{if uid}[{uid}] {end}{msg}',
} as const;

function stdoutStream(pretty: boolean): DestinationStream {
	const prettyTarget = pretty ? resolvePrettyTarget() : undefined;
	return prettyTarget
		? pino.transport({ target: prettyTarget, options: { ...PRETTY_OPTIONS } })
		: pino.destination({ dest: 1, sync: true });
}

/** JSON em stdout (OTel/Loki) e, com `otlp`, também LogRecords para o SDK OTel. */
export function createLogger({
	level,
	resource,
	pretty = false,
	otlp = false,
	destination,
}: CreateLoggerOptions): Logger {
	const primary = destination ?? stdoutStream(pretty);
	const target = otlp
		? pino.multistream([
				{ level: 'trace', stream: primary },
				{
					level: 'trace',
					stream: createOtelLogStream(LOG_SCOPE, Object.keys(resource)),
				},
			])
		: primary;
	const options: LoggerOptions = {
		level,
		// Console de dev: sem resource no JSON (o LoggerProvider OTel já carrega o resource).
		base: pretty ? {} : resource,
		timestamp: pino.stdTimeFunctions.isoTime,
		formatters: {
			level: (label) => ({
				level: label,
				severityText: label.toUpperCase(),
				severityNumber: OTEL_SEVERITY_NUMBER[label] ?? 0,
			}),
		},
		mixin: correlationFields,
		redact: { paths: REDACT_PATHS, censor: REDACTED },
	};
	const logger = pino(options, target);
	if (pretty && !destination && !resolvePrettyTarget()) {
		logger.warn('logger pretty resultado=indisponivel fallback=json');
	}
	return logger;
}

let cached: Logger | undefined;

/** Logger do processo (lazy: env lido na 1ª chamada, dentro de handler/middleware/plugin). */
export function getLogger(): Logger {
	if (!cached) {
		const env = getServerEnv();
		cached = createLogger({
			level: resolveLogLevel(env),
			resource: resolveServiceResource(env),
			pretty: resolveLogPretty(env),
			otlp: env.OTEL_ENABLED,
		});
	}
	return cached;
}

type IdentifierFormatter = (value: string | null | undefined) => string;

/**
 * Par INFO mascarado + DEBUG aberto com a mesma mensagem (`contexto acao chave=valor`).
 * `id` mascara no INFO e mantém aberto no DEBUG.
 */
export function logStep(build: (id: IdentifierFormatter) => string) {
	const logger = getLogger();
	logger.info(build(maskIdentifier));
	if (logger.isLevelEnabled('debug')) logger.debug(build(openIdentifier));
}
