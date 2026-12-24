import { context, logs } from '@opentelemetry/api';
import type {
	AttributeValue,
	Attributes,
	SeverityNumber,
} from '@opentelemetry/api';
import type { DestinationStream } from 'pino';

/** Já viram campo próprio do LogRecord, resource ou contexto de trace — não repetir como atributo. */
const RECORD_KEYS = new Set([
	'level',
	'severityText',
	'severityNumber',
	'time',
	'msg',
	'err',
	'trace_id',
	'span_id',
	'trace_flags',
]);

interface SerializedError {
	type?: string;
	message?: string;
	stack?: string;
}

function exceptionAttributes(err: unknown): Attributes {
	if (!err || typeof err !== 'object') return {};
	const { type, message, stack } = err as SerializedError;
	return {
		...(type ? { 'exception.type': type } : {}),
		...(message ? { 'exception.message': message } : {}),
		...(stack ? { 'exception.stacktrace': stack } : {}),
	};
}

function isPrimitive(value: unknown) {
	return (
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	);
}

/** Atributo OTel aceita primitivo ou array homogêneo de primitivos; o resto vira JSON. */
function toAttributeValue(value: unknown): AttributeValue | undefined {
	if (value === null || value === undefined) return undefined;
	if (isPrimitive(value)) return value;
	if (Array.isArray(value) && value.every(isPrimitive)) {
		return value;
	}
	return JSON.stringify(value);
}

/**
 * Destino Pino que reemite cada linha JSON (já com redact/mixin aplicados) como LogRecord OTel.
 * Escrita síncrona: `context.active()` ainda é o do chamador, então trace_id/span_id vão no record.
 */
export function createOtelLogStream(
	scopeName: string,
	resourceKeys: Iterable<string>,
): DestinationStream {
	const skip = new Set([...RECORD_KEYS, ...resourceKeys]);
	return {
		write(line: string) {
			let record: Record<string, unknown>;
			try {
				record = JSON.parse(line) as Record<string, unknown>;
			} catch {
				return;
			}
			const attributes = exceptionAttributes(record.err);
			for (const [key, raw] of Object.entries(record)) {
				if (skip.has(key)) continue;
				const value = toAttributeValue(raw);
				if (value !== undefined) attributes[key] = value;
			}
			logs.getLogger(scopeName).emit({
				body: typeof record.msg === 'string' ? record.msg : undefined,
				severityNumber: record.severityNumber as SeverityNumber | undefined,
				severityText:
					typeof record.severityText === 'string'
						? record.severityText
						: undefined,
				timestamp:
					typeof record.time === 'string' ? new Date(record.time) : undefined,
				attributes,
				context: context.active(),
			});
		},
	};
}
