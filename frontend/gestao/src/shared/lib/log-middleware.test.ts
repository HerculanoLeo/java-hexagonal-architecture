// @vitest-environment node
import {context, trace} from '@opentelemetry/api';
import {InMemorySpanExporter, SimpleSpanProcessor, TracerProvider,} from '@opentelemetry/sdk-trace';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {requestLogMiddleware} from './log-middleware';

const mocks = vi.hoisted(() => ({
	logger: { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() },
	recordHttpServerRequest: vi.fn(),
}));

vi.mock('@tanstack/react-start/server', () => ({
	setResponseHeader: vi.fn(),
}));

vi.mock('./logger.server', () => ({
	getLogger: () => mocks.logger,
}));

vi.mock('./telemetry.server', async (importOriginal) => ({
	...(await importOriginal<object>()),
	recordHttpServerRequest: mocks.recordHttpServerRequest,
}));

type ServerOptions = Parameters<
	NonNullable<typeof requestLogMiddleware.options.server>
>[0];

let exporter: InMemorySpanExporter;

beforeEach(() => {
	exporter = new InMemorySpanExporter();
	trace.setGlobalTracerProvider(
		new TracerProvider({
			spanProcessors: [new SimpleSpanProcessor({ exporter })],
		}),
	);
});

afterEach(() => {
	trace.disable();
	context.disable();
});

function run(options: {
	pathname: string;
	handlerType: 'serverFn' | 'router';
	status: number;
	serverFnMeta?: { id: string; name: string; filename: string };
}) {
	const server = requestLogMiddleware.options.server;
	if (!server) throw new Error('requestLogMiddleware sem server');
	return server({
		request: new Request(`http://bff${options.pathname}`),
		pathname: options.pathname,
		handlerType: options.handlerType,
		serverFnMeta: options.serverFnMeta,
		context: {},
		next: () =>
			Promise.resolve({
				response: new Response(null, { status: options.status }),
			}),
	} as unknown as ServerOptions);
}

const serverFn = {
	pathname: '/_serverFn/5d1941b4',
	handlerType: 'serverFn' as const,
	serverFnMeta: {
		id: '5d1941b4',
		name: 'getUsuarioAtualFn',
		filename: 'src/entities/usuario/api/usuario.functions.ts',
	},
};

describe('requestLogMiddleware', () => {
	it('server fn com sucesso: DEBUG, sem métrica HTTP e span com o nome da fn', async () => {
		await run({ ...serverFn, status: 200 });

		expect(mocks.logger.info).not.toHaveBeenCalled();
		expect(mocks.logger.debug).toHaveBeenCalledWith(
			expect.stringContaining('fn=getUsuarioAtualFn status=200'),
		);
		expect(mocks.recordHttpServerRequest).not.toHaveBeenCalled();

		const [span] = exporter.getFinishedSpans();
		expect(span.name).toBe('GET serverfn getUsuarioAtualFn');
		expect(span.attributes['code.function.name']).toBe('getUsuarioAtualFn');
	});

	it('server fn com 5xx continua em WARN', async () => {
		await run({ ...serverFn, status: 502 });

		expect(mocks.logger.warn).toHaveBeenCalledWith(
			expect.stringContaining('status=502'),
		);
		expect(mocks.logger.debug).not.toHaveBeenCalled();
	});

	it('rota comum: INFO, métrica HTTP e span pela rota normalizada', async () => {
		await run({
			pathname: '/usuarios/0195f3a2',
			handlerType: 'router',
			status: 200,
		});

		expect(mocks.logger.info).toHaveBeenCalledWith(
			expect.stringContaining('rota=/usuarios/0195f3a2 status=200'),
		);
		expect(mocks.recordHttpServerRequest).toHaveBeenCalledWith(
			expect.objectContaining({ route: '/usuarios/{id}', status: 200 }),
		);
		expect(exporter.getFinishedSpans()[0].name).toBe('GET /usuarios/{id}');
	});

	it('rota comum com 5xx: WARN e métrica registrada', async () => {
		await run({ pathname: '/usuarios', handlerType: 'router', status: 503 });

		expect(mocks.logger.warn).toHaveBeenCalledWith(
			expect.stringContaining('status=503'),
		);
		expect(mocks.recordHttpServerRequest).toHaveBeenCalledWith(
			expect.objectContaining({ status: 503 }),
		);
	});
});
