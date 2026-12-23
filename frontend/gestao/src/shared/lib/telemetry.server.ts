import {
	DiagLogLevel,
	context,
	diag,
	logs,
	metrics,
	propagation,
	trace,
} from '@opentelemetry/api';
import type {
	Histogram,
	MeterProvider as ApiMeterProvider,
} from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import {
	CompositePropagator,
	W3CBaggagePropagator,
	W3CTraceContextPropagator,
} from '@opentelemetry/core';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-proto';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
	BatchLogRecordProcessor,
	LoggerProvider,
} from '@opentelemetry/sdk-logs';
import {
	MeterProvider,
	PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics';
import {
	AlwaysOffSampler,
	AlwaysOnSampler,
	BatchSpanProcessor,
	ParentBasedSampler,
	TraceIdRatioBasedSampler,
	TracerProvider,
} from '@opentelemetry/sdk-trace';
import type { Sampler, Span, SpanProcessor } from '@opentelemetry/sdk-trace';
import { PrismaInstrumentation } from '@prisma/instrumentation';

import type { ServerEnv } from '@/shared/config/env.server';

import { createLogger } from './logger.server';
import { resolveServiceResource } from './service-resource.server';

export const TELEMETRY_SCOPE = 'gestao-bff';

type TelemetryEnv = Pick<
	ServerEnv,
	| 'NODE_ENV'
	| 'VERSION'
	| 'LOG_PRETTY'
	| 'OTEL_ENABLED'
	| 'OTEL_SERVICE_NAME'
	| 'OTEL_EXPORTER_OTLP_ENDPOINT'
	| 'OTEL_RESOURCE_ATTRIBUTES'
	| 'OTEL_TRACES_SAMPLER'
	| 'OTEL_TRACES_SAMPLER_ARG'
	| 'OTEL_METRIC_EXPORT_INTERVAL'
>;

export interface Telemetry {
	shutdown: () => Promise<void>;
}

/** Mesmos valores de `OTEL_TRACES_SAMPLER` do SDK Java (o `.env` do compose é compartilhado). */
export function buildSampler(
	env: Pick<TelemetryEnv, 'OTEL_TRACES_SAMPLER' | 'OTEL_TRACES_SAMPLER_ARG'>,
): Sampler {
	const ratio = new TraceIdRatioBasedSampler(env.OTEL_TRACES_SAMPLER_ARG);
	switch (env.OTEL_TRACES_SAMPLER) {
		case 'always_on':
			return new AlwaysOnSampler();
		case 'always_off':
			return new AlwaysOffSampler();
		case 'traceidratio':
			return ratio;
		case 'parentbased_always_off':
			return new ParentBasedSampler({ root: new AlwaysOffSampler() });
		case 'parentbased_traceidratio':
			return new ParentBasedSampler({ root: ratio });
		case 'parentbased_always_on':
			return new ParentBasedSampler({ root: new AlwaysOnSampler() });
	}
}

/** Query string pode carregar PII (filtros) ou `code`/`state` do OIDC: some de `url.full`/`url.query`. */
export class UrlQueryRedactingSpanProcessor implements SpanProcessor {
	onStart(span: Span) {
		const full = span.attributes['url.full'];
		if (typeof full === 'string' && full.includes('?')) {
			span.setAttribute('url.full', full.slice(0, full.indexOf('?')));
		}
		if (span.attributes['url.query'] !== undefined) {
			span.setAttribute('url.query', 'REDACTED');
		}
	}
	onEnd() {}
	forceFlush() {
		return Promise.resolve();
	}
	shutdown() {
		return Promise.resolve();
	}
}

const TELEMETRY_KEY = Symbol.for('gestao.telemetry');

type TelemetryGlobal = typeof globalThis & { [TELEMETRY_KEY]?: Telemetry };

/**
 * Sobe o SDK OTel (traces, métricas, logs → OTLP/HTTP protobuf). `OTEL_ENABLED=false` → `undefined`
 * e nada é registrado. Idempotente por processo (HMR do dev reexecuta o plugin).
 */
export function startTelemetry(env: TelemetryEnv): Telemetry | undefined {
	if (!env.OTEL_ENABLED) return undefined;
	const holder = globalThis as TelemetryGlobal;
	const existing = holder[TELEMETRY_KEY];
	if (existing) return existing;

	const serviceResource = resolveServiceResource(env);
	// Só stdout: erro de export reenviado pela ponte OTLP realimentaria o próprio exporter.
	const diagLogger = createLogger({
		level: 'warn',
		resource: serviceResource,
		pretty: env.LOG_PRETTY,
	});
	const describe = (args: Array<unknown>) =>
		args
			.map((arg) => (arg instanceof Error ? arg.message : String(arg)))
			.join(' ');
	diag.setLogger(
		{
			error: (message, ...args) =>
				diagLogger.error(`otel diag ${message} ${describe(args)}`.trim()),
			warn: (message, ...args) =>
				diagLogger.warn(`otel diag ${message} ${describe(args)}`.trim()),
			info: () => {},
			debug: () => {},
			verbose: () => {},
		},
		DiagLogLevel.WARN,
	);

	const resource = resourceFromAttributes(serviceResource);
	const endpoint = env.OTEL_EXPORTER_OTLP_ENDPOINT.replace(/\/+$/, '');

	context.setGlobalContextManager(
		new AsyncLocalStorageContextManager().enable(),
	);
	propagation.setGlobalPropagator(
		new CompositePropagator({
			propagators: [
				new W3CTraceContextPropagator(),
				new W3CBaggagePropagator(),
			],
		}),
	);

	const tracerProvider = new TracerProvider({
		resource,
		sampler: buildSampler(env),
		spanProcessors: [
			new UrlQueryRedactingSpanProcessor(),
			new BatchSpanProcessor({
				exporter: new OTLPTraceExporter({ url: `${endpoint}/v1/traces` }),
			}),
		],
	});
	trace.setGlobalTracerProvider(tracerProvider);

	const meterProvider = new MeterProvider({
		resource,
		readers: [
			new PeriodicExportingMetricReader({
				exporter: new OTLPMetricExporter({ url: `${endpoint}/v1/metrics` }),
				exportIntervalMillis: env.OTEL_METRIC_EXPORT_INTERVAL,
			}),
		],
	});
	metrics.setGlobalMeterProvider(meterProvider);

	const loggerProvider = new LoggerProvider({
		resource,
		processors: [
			new BatchLogRecordProcessor({
				exporter: new OTLPLogExporter({ url: `${endpoint}/v1/logs` }),
			}),
		],
	});
	logs.setGlobalLoggerProvider(loggerProvider);

	// Ambas funcionam com código bundlado: undici via diagnostics_channel, Prisma via hook global do client.
	const unregister = registerInstrumentations({
		tracerProvider,
		meterProvider,
		instrumentations: [
			new UndiciInstrumentation(),
			new PrismaInstrumentation(),
		],
	});

	const telemetry: Telemetry = {
		shutdown: async () => {
			unregister();
			await Promise.allSettled([
				tracerProvider.shutdown(),
				meterProvider.shutdown(),
				loggerProvider.shutdown(),
			]);
			delete holder[TELEMETRY_KEY];
		},
	};
	holder[TELEMETRY_KEY] = telemetry;
	return telemetry;
}

/** Segmentos com dígito/`@` viram `{id}` (cardinalidade baixa); server fns mantêm o id da fn. */
export function normalizeRoute(pathname: string) {
	if (pathname.startsWith('/_serverFn/')) return pathname;
	return pathname
		.split('/')
		.map((segment) => (/[\d@]/.test(segment) ? '{id}' : segment))
		.join('/');
}

function outcomeOf(status: number) {
	if (status >= 500) return 'SERVER_ERROR';
	if (status >= 400) return 'CLIENT_ERROR';
	if (status >= 300) return 'REDIRECTION';
	if (status >= 200) return 'SUCCESS';
	return status >= 100 ? 'INFORMATIONAL' : 'UNKNOWN';
}

let httpServerRequests:
	{ provider: ApiMeterProvider; histogram: Histogram } | undefined;

/**
 * `http.server.requests` (ms) com as tags do Micrometer (`method`, `uri`, `status`, `outcome`, `exception`):
 * mesma métrica dos painéis do backend (`http_server_requests_milliseconds_*`, `application` = service.name).
 */
export function recordHttpServerRequest(request: {
	method: string;
	route: string;
	status: number;
	durationMs: number;
	exception?: string;
}) {
	const provider = metrics.getMeterProvider();
	if (httpServerRequests?.provider !== provider) {
		httpServerRequests = {
			provider,
			histogram: provider
				.getMeter(TELEMETRY_SCOPE)
				.createHistogram('http.server.requests', {
					unit: 'ms',
					description: 'Duração das requisições HTTP do BFF',
				}),
		};
	}
	httpServerRequests.histogram.record(request.durationMs, {
		method: request.method,
		uri: request.route,
		status: String(request.status),
		outcome: outcomeOf(request.status),
		exception: request.exception ?? 'none',
	});
}
