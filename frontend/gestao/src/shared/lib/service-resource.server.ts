import type { ServerEnv } from '@/shared/config/env.server';

export type ServiceResource = Record<string, string>;

/** Formato W3C/OTel de `OTEL_RESOURCE_ATTRIBUTES`: `k=v,k2=v2` com valores percent-encoded. */
export function parseResourceAttributes(
	raw: string | undefined,
): ServiceResource {
	const attributes: ServiceResource = {};
	for (const pair of raw?.split(',') ?? []) {
		const separator = pair.indexOf('=');
		if (separator <= 0) continue;
		const key = pair.slice(0, separator).trim();
		const value = pair.slice(separator + 1).trim();
		if (!key || !value) continue;
		try {
			attributes[key] = decodeURIComponent(value);
		} catch {
			attributes[key] = value;
		}
	}
	return attributes;
}

/**
 * Atributos de serviço dos logs (stdout e OTLP), traces e métricas.
 * `OTEL_RESOURCE_ATTRIBUTES` sobrescreve os padrões; `OTEL_SERVICE_NAME` sempre vence (spec OTel).
 */
export function resolveServiceResource(
	env: Pick<
		ServerEnv,
		'NODE_ENV' | 'VERSION' | 'OTEL_SERVICE_NAME' | 'OTEL_RESOURCE_ATTRIBUTES'
	>,
): ServiceResource {
	return {
		'service.version': env.VERSION,
		'deployment.environment': env.NODE_ENV,
		...parseResourceAttributes(env.OTEL_RESOURCE_ATTRIBUTES),
		'service.name': env.OTEL_SERVICE_NAME,
	};
}
