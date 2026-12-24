import {createEnv} from '@t3-oss/env-core';
import {z} from 'zod';

const schema = {
	NODE_ENV: z
		.enum(['development', 'test', 'production'])
		.default('development'),
	VERSION: z.string().default('0.0.0'),
	APP_URL: z.url(),
	BACKEND_URL: z.url(),
	DATABASE_URL: z.url(),
	OIDC_ISSUER: z.url(),
	OIDC_CLIENT_ID: z.string().min(1),
	OIDC_CLIENT_SECRET: z.string().optional(),
	OIDC_SCOPES: z.string().default('openid profile email'),
	OIDC_ROLES_CLAIMS: z.string().default('resource_access.starter.roles'),
	SESSION_SECRET: z.string().min(32),
	SESSION_COOKIE_NAME: z.string().optional(),
	SESSION_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(28_800),
	/** Fuso usado para converter filtros de data (`yyyy-MM-dd`) em intervalos ISO. */
	APP_TIME_ZONE: z.string().default('America/Sao_Paulo'),
	/** Sem valor: `info` em produção, `silent` em teste, `debug` no resto. */
	LOG_LEVEL: z
		.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
		.optional(),
	/** `true` formata com `pino-pretty` (devDependency). Sem valor: ligado só em `development`. */
	LOG_PRETTY: z.stringbool().optional(),
	/** Push OTLP (traces, métricas, logs) para o collector. Desligado: API OTel fica no-op. */
	OTEL_ENABLED: z.stringbool().default(false),
	OTEL_SERVICE_NAME: z.string().min(1).default('gestao-bff'),
	/** Base OTLP/HTTP (protobuf); os paths `/v1/{traces,metrics,logs}` são anexados. */
	OTEL_EXPORTER_OTLP_ENDPOINT: z.url().default('http://otel:4318'),
	/** `chave=valor,chave2=valor2` (ex.: `deployment.environment=prod,service.namespace=starter`). */
	OTEL_RESOURCE_ATTRIBUTES: z.string().optional(),
	OTEL_TRACES_SAMPLER: z
		.enum([
			'always_on',
			'always_off',
			'traceidratio',
			'parentbased_always_on',
			'parentbased_always_off',
			'parentbased_traceidratio',
		])
		.default('parentbased_always_on'),
	OTEL_TRACES_SAMPLER_ARG: z.coerce.number().min(0).max(1).default(1),
	OTEL_METRIC_EXPORT_INTERVAL: z.coerce
		.number()
		.int()
		.positive()
		.default(60_000),
};

export type ServerEnv = ReturnType<typeof parseServerEnv>;

function parseServerEnv(runtimeEnv: Record<string, string | undefined>) {
	return createEnv({
		server: schema,
		runtimeEnv,
		emptyStringAsUndefined: true,
	});
}

let cached: ServerEnv | undefined;

/** Lido sob demanda (por request), nunca em module scope. */
export function getServerEnv(): ServerEnv {
	cached ??= parseServerEnv(process.env);
	return cached;
}

export function parseServerEnvForTest(
	runtimeEnv: Record<string, string | undefined>,
) {
	return parseServerEnv(runtimeEnv);
}

export function isProduction() {
	return getServerEnv().NODE_ENV === 'production';
}

export function resolveLogLevel(
	env: Pick<ServerEnv, 'NODE_ENV' | 'LOG_LEVEL'>,
) {
	if (env.LOG_LEVEL) return env.LOG_LEVEL;
	if (env.NODE_ENV === 'production') return 'info';
	return env.NODE_ENV === 'test' ? 'silent' : 'debug';
}

/** Console colorido (pino-pretty) só em desenvolvimento; `LOG_PRETTY` explícito sempre vence. */
export function resolveLogPretty(
	env: Pick<ServerEnv, 'NODE_ENV' | 'LOG_PRETTY'>,
) {
	return env.LOG_PRETTY ?? env.NODE_ENV === 'development';
}

export function getSessionCookieName() {
	const env = getServerEnv();
	if (env.SESSION_COOKIE_NAME) return env.SESSION_COOKIE_NAME;
	return env.NODE_ENV === 'production' ? '__Host-gestao.sid' : 'gestao.sid';
}
