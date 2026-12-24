// @vitest-environment node
import type {Context, ContextManager} from '@opentelemetry/api';
import {context, ROOT_CONTEXT, trace, TraceFlags} from '@opentelemetry/api';
import {prettyFactory} from 'pino-pretty';
import {afterEach, describe, expect, it} from 'vitest';

import {resolveLogPretty} from '@/shared/config/env.server';

import {runWithLogContext, setLogUsuario} from './log-context.server';
import {createLogger, PRETTY_OPTIONS, REDACTED} from './logger.server';

function captureLogger(level: 'info' | 'debug' = 'info') {
	const lines: Array<Record<string, unknown>> = [];
	const logger = createLogger({
		level,
		resource: {
			'service.name': 'gestao-teste',
			'service.version': '1.2.3',
			'deployment.environment': 'test',
		},
		destination: {
			write: (chunk: string) => {
				lines.push(JSON.parse(chunk) as Record<string, unknown>);
			},
		},
	});
	return { logger, lines };
}

/** Context manager síncrono mínimo — basta para `context.with` no teste. */
class StackContextManager implements ContextManager {
	private current: Context = ROOT_CONTEXT;
	active() {
		return this.current;
	}
	with<
		TArgs extends Array<unknown>,
		TFn extends (...args: TArgs) => ReturnType<TFn>,
	>(
		ctx: Context,
		fn: TFn,
		thisArg?: ThisParameterType<TFn>,
		...args: TArgs
	): ReturnType<TFn> {
		const previous = this.current;
		this.current = ctx;
		try {
			return fn.call(thisArg, ...args);
		} finally {
			this.current = previous;
		}
	}
	bind<T>(_ctx: Context, target: T) {
		return target;
	}
	enable() {
		return this;
	}
	disable() {
		this.current = ROOT_CONTEXT;
		return this;
	}
}

afterEach(() => {
	context.disable();
});

describe('logger estruturado (OTel)', () => {
	it('emite JSON com recurso de serviço e severidade OTel', () => {
		const { logger, lines } = captureLogger();
		logger.warn('auth session.refresh resultado=falha');

		expect(lines).toHaveLength(1);
		expect(lines[0]).toMatchObject({
			'service.name': 'gestao-teste',
			'service.version': '1.2.3',
			'deployment.environment': 'test',
			level: 'warn',
			severityText: 'WARN',
			severityNumber: 13,
			msg: 'auth session.refresh resultado=falha',
		});
		expect(typeof lines[0]?.time).toBe('string');
	});

	it('respeita o nível: debug só quando habilitado', () => {
		const info = captureLogger('info');
		info.logger.debug('x');
		expect(info.lines).toHaveLength(0);

		const debug = captureLogger('debug');
		debug.logger.debug('x');
		expect(debug.lines[0]).toMatchObject({
			severityText: 'DEBUG',
			severityNumber: 5,
		});
	});

	it('serializa erro estruturado em `err`', () => {
		const { logger, lines } = captureLogger();
		logger.error({ err: new Error('boom') }, 'http erro');
		expect(lines[0]?.err).toMatchObject({ type: 'Error', message: 'boom' });
		expect(lines[0]?.severityNumber).toBe(17);
	});

	it('injeta uid e usuario do contexto do request', () => {
		const { logger, lines } = captureLogger();
		logger.info('fora');
		runWithLogContext({ uid: 'req-1' }, () => {
			logger.info('antes');
			setLogUsuario('fulano');
			logger.info('depois');
		});

		expect(lines[0]).not.toHaveProperty('uid');
		expect(lines[1]).toMatchObject({ uid: 'req-1' });
		expect(lines[1]).not.toHaveProperty('usuario');
		expect(lines[2]).toMatchObject({ uid: 'req-1', usuario: 'fulano' });
	});

	it('injeta trace_id/span_id/trace_flags do span OTel ativo', () => {
		context.setGlobalContextManager(new StackContextManager());
		const spanContext = {
			traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
			spanId: '00f067aa0ba902b7',
			traceFlags: TraceFlags.SAMPLED,
		};
		const { logger, lines } = captureLogger();

		context.with(trace.setSpanContext(context.active(), spanContext), () =>
			logger.info('com span'),
		);
		logger.info('sem span');

		expect(lines[0]).toMatchObject({
			trace_id: spanContext.traceId,
			span_id: spanContext.spanId,
			trace_flags: '01',
		});
		expect(lines[1]).not.toHaveProperty('trace_id');
	});
});

describe('console de dev (pino-pretty)', () => {
	it('LOG_PRETTY padrão: ligado só em development; valor explícito vence', () => {
		expect(resolveLogPretty({ NODE_ENV: 'development' })).toBe(true);
		expect(resolveLogPretty({ NODE_ENV: 'production' })).toBe(false);
		expect(resolveLogPretty({ NODE_ENV: 'test' })).toBe(false);
		expect(resolveLogPretty({ NODE_ENV: 'production', LOG_PRETTY: true })).toBe(
			true,
		);
		expect(
			resolveLogPretty({ NODE_ENV: 'development', LOG_PRETTY: false }),
		).toBe(false);
	});

	it('linha única com [uid] na frente e sem campos de resource/OTel repetidos', () => {
		const raw: Array<string> = [];
		const logger = createLogger({
			level: 'info',
			pretty: true,
			resource: {
				'service.name': 'gestao-teste',
				'service.version': '1.2.3',
				'deployment.environment': 'dev',
			},
			destination: { write: (chunk: string) => raw.push(chunk) },
		});

		runWithLogContext({ uid: 'req-1' }, () =>
			logger.info('backend GET path=/sistema/usuario status=200'),
		);

		const pretty = prettyFactory({ ...PRETTY_OPTIONS, colorize: false });
		const out = String(pretty(raw[0]));

		expect(out.trim().split('\n')).toHaveLength(1);
		expect(out).toContain('INFO');
		expect(out).toContain(
			'[req-1] backend GET path=/sistema/usuario status=200',
		);
		expect(out).not.toContain('gestao-teste');
		expect(out).not.toContain('service.name');
		expect(out).not.toContain('severityNumber');
	});
});

describe('redaction', () => {
	it('mascara headers e campos sensíveis em qualquer nível de aninhamento comum', () => {
		const { logger, lines } = captureLogger();
		logger.info(
			{
				password: 'p1',
				token: 't1',
				headers: {
					authorization: 'Bearer abc',
					Authorization: 'Bearer ABC',
					cookie: 'sid=1',
					'set-cookie': 'sid=2',
					accept: 'application/json',
				},
				req: { headers: { authorization: 'Bearer req', cookie: 'c' } },
				res: { headers: { 'set-cookie': 'sid=3' } },
				tokens: {
					access_token: 'a',
					refresh_token: 'r',
					id_token: 'i',
				},
				oidc: { client: { client_secret: 's', id: 'webapp' } },
				secret: 'x',
			},
			'teste',
		);

		const raw = JSON.stringify(lines[0]);
		for (const value of [
			'p1',
			't1',
			'Bearer abc',
			'Bearer ABC',
			'sid=1',
			'sid=2',
			'sid=3',
			'Bearer req',
			'"a"',
			'"r"',
			'"i"',
			'"s"',
			'"x"',
		]) {
			expect(raw).not.toContain(value);
		}
		expect(lines[0]).toMatchObject({
			password: REDACTED,
			headers: { authorization: REDACTED, accept: 'application/json' },
			req: { headers: { authorization: REDACTED, cookie: REDACTED } },
			res: { headers: { 'set-cookie': REDACTED } },
			tokens: { refresh_token: REDACTED },
			oidc: { client: { client_secret: REDACTED, id: 'webapp' } },
		});
	});
});
