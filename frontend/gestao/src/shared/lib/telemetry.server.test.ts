// @vitest-environment node
import {
	context,
	isSpanContextValid,
	logs,
	metrics,
	propagation,
	trace,
} from '@opentelemetry/api';
import {
	InMemoryLogRecordExporter,
	LoggerProvider,
	SimpleLogRecordProcessor,
} from '@opentelemetry/sdk-logs';
import {
	AggregationTemporality,
	InMemoryMetricExporter,
	MeterProvider,
	PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics';
import {
	InMemorySpanExporter,
	SimpleSpanProcessor,
	TracerProvider,
} from '@opentelemetry/sdk-trace';
import { afterEach, describe, expect, it } from 'vitest';

import { REDACTED, createLogger } from './logger.server';
import {
	parseResourceAttributes,
	resolveServiceResource,
} from './service-resource.server';
import {
	UrlQueryRedactingSpanProcessor,
	buildSampler,
	normalizeRoute,
	recordHttpServerRequest,
	startTelemetry,
} from './telemetry.server';

const baseEnv = {
	NODE_ENV: 'production',
	VERSION: '1.2.3',
	LOG_PRETTY: false,
	OTEL_ENABLED: false,
	OTEL_SERVICE_NAME: 'gestao-bff',
	OTEL_EXPORTER_OTLP_ENDPOINT: 'http://127.0.0.1:1',
	OTEL_RESOURCE_ATTRIBUTES: undefined,
	OTEL_TRACES_SAMPLER: 'parentbased_always_on',
	OTEL_TRACES_SAMPLER_ARG: 1,
	OTEL_METRIC_EXPORT_INTERVAL: 60_000,
} as const;

afterEach(() => {
	trace.disable();
	metrics.disable();
	logs.disable();
	propagation.disable();
	context.disable();
});

describe('resource de serviço', () => {
	it('lê OTEL_RESOURCE_ATTRIBUTES (percent-encoded) e ignora pares inválidos', () => {
		expect(
			parseResourceAttributes(
				'service.namespace=starter, deployment.environment=prod,x=a%2Cb,=y,semvalor',
			),
		).toEqual({
			'service.namespace': 'starter',
			'deployment.environment': 'prod',
			x: 'a,b',
		});
		expect(parseResourceAttributes(undefined)).toEqual({});
	});

	it('OTEL_RESOURCE_ATTRIBUTES sobrescreve padrões; OTEL_SERVICE_NAME sempre vence', () => {
		expect(
			resolveServiceResource({
				...baseEnv,
				OTEL_RESOURCE_ATTRIBUTES:
					'deployment.environment=dev,service.name=outro,service.namespace=starter',
			}),
		).toEqual({
			'service.name': 'gestao-bff',
			'service.version': '1.2.3',
			'deployment.environment': 'dev',
			'service.namespace': 'starter',
		});
	});
});

describe('sampler', () => {
	it.each([
		['always_on', 'AlwaysOnSampler'],
		['always_off', 'AlwaysOffSampler'],
		['traceidratio', 'TraceIdRatioBased{0.1}'],
		['parentbased_always_on', 'ParentBased{root=AlwaysOnSampler'],
		['parentbased_always_off', 'ParentBased{root=AlwaysOffSampler'],
		['parentbased_traceidratio', 'ParentBased{root=TraceIdRatioBased{0.1}'],
	] as const)('%s', (sampler, expected) => {
		expect(
			buildSampler({
				OTEL_TRACES_SAMPLER: sampler,
				OTEL_TRACES_SAMPLER_ARG: 0.1,
			}).toString(),
		).toContain(expected);
	});
});

describe('spans', () => {
	it('remove query string de url.full e url.query (code/state OIDC, filtros com PII)', () => {
		const exporter = new InMemorySpanExporter();
		const provider = new TracerProvider({
			spanProcessors: [
				new UrlQueryRedactingSpanProcessor(),
				new SimpleSpanProcessor({ exporter }),
			],
		});
		provider
			.getTracer('teste')
			.startSpan('GET', {
				attributes: {
					'url.full': 'https://kc/token?code=abc&state=xyz',
					'url.query': 'code=abc&state=xyz',
				},
			})
			.end();

		const [span] = exporter.getFinishedSpans();
		expect(span.attributes['url.full']).toBe('https://kc/token');
		expect(span.attributes['url.query']).toBe('REDACTED');
	});

	it('normaliza rota para baixa cardinalidade', () => {
		expect(normalizeRoute('/usuarios/0195f3a2-abcd/grupos')).toBe(
			'/usuarios/{id}/grupos',
		);
		expect(normalizeRoute('/convites/ana@x.com')).toBe('/convites/{id}');
		expect(normalizeRoute('/_serverFn/abc123')).toBe('/_serverFn/abc123');
	});
});

describe('métrica http.server.requests', () => {
	it('registra histograma em ms com as tags do Micrometer', async () => {
		const reader = new PeriodicExportingMetricReader({
			exporter: new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE),
			exportIntervalMillis: 3_600_000,
		});
		metrics.setGlobalMeterProvider(new MeterProvider({ readers: [reader] }));

		recordHttpServerRequest({
			method: 'GET',
			route: '/usuarios',
			status: 503,
			durationMs: 42,
		});

		const { resourceMetrics } = await reader.collect();
		const metric = resourceMetrics.scopeMetrics[0].metrics[0];
		expect(metric.descriptor).toMatchObject({
			name: 'http.server.requests',
			unit: 'ms',
		});
		expect(metric.dataPoints[0].attributes).toEqual({
			method: 'GET',
			uri: '/usuarios',
			status: '503',
			outcome: 'SERVER_ERROR',
			exception: 'none',
		});
		await reader.shutdown();
	});
});

describe('ponte pino → LogRecord OTel', () => {
	it('reemite a linha já mascarada, sem duplicar resource', () => {
		const exporter = new InMemoryLogRecordExporter();
		logs.setGlobalLoggerProvider(
			new LoggerProvider({
				processors: [new SimpleLogRecordProcessor({ exporter })],
			}),
		);
		const stdout: Array<string> = [];
		const logger = createLogger({
			level: 'info',
			resource: { 'service.name': 'gestao-bff', 'service.version': '1.2.3' },
			otlp: true,
			destination: { write: (line: string) => stdout.push(line) },
		});

		logger.error(
			{
				err: new TypeError('falhou'),
				password: 'segredo',
				filtro: { nome: 'Ana' },
				backendUid: 'abc',
			},
			'backend chamada resultado=erro',
		);

		expect(stdout).toHaveLength(1);
		const [record] = exporter.getFinishedLogRecords();
		expect(record.body).toBe('backend chamada resultado=erro');
		expect(record.severityNumber).toBe(17);
		expect(record.severityText).toBe('ERROR');
		expect(record.attributes).toMatchObject({
			'exception.type': 'TypeError',
			'exception.message': 'falhou',
			password: REDACTED,
			filtro: '{"nome":"Ana"}',
			backendUid: 'abc',
		});
		expect(record.attributes).not.toHaveProperty('service.name');
		expect(record.attributes).not.toHaveProperty('msg');
	});
});

describe('startTelemetry', () => {
	it('OTEL_ENABLED=false não registra nada', () => {
		expect(startTelemetry(baseEnv)).toBeUndefined();
		const span = trace.getTracer('teste').startSpan('x');
		expect(isSpanContextValid(span.spanContext())).toBe(false);
	});

	it('OTEL_ENABLED=true registra o SDK uma única vez por processo', async () => {
		const telemetry = startTelemetry({ ...baseEnv, OTEL_ENABLED: true });
		expect(telemetry).toBeDefined();
		expect(startTelemetry({ ...baseEnv, OTEL_ENABLED: true })).toBe(telemetry);

		const span = trace.getTracer('teste').startSpan('x');
		expect(isSpanContextValid(span.spanContext())).toBe(true);

		await telemetry?.shutdown();
	});
});
