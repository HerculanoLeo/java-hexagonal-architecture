import { definePlugin } from 'nitro';

import { getServerEnv } from '@/shared/config/env.server';
import { getLogger } from '@/shared/lib/logger.server';
import { startTelemetry } from '@/shared/lib/telemetry.server';

/**
 * Plugin de runtime do Nitro: sobe o SDK OTel antes do 1º request (push OTLP de traces, métricas e logs)
 * e faz flush no `close` (após o drain do SIGTERM). `OTEL_ENABLED=false` → no-op.
 */
export default definePlugin((nitroApp) => {
	const env = getServerEnv();
	const telemetry = startTelemetry(env);
	if (!telemetry) {
		getLogger().debug('telemetry inicio resultado=desativado');
		return;
	}
	getLogger().info(
		`telemetry inicio resultado=ativo servico=${env.OTEL_SERVICE_NAME} endpoint=${env.OTEL_EXPORTER_OTLP_ENDPOINT} sampler=${env.OTEL_TRACES_SAMPLER}`,
	);
	nitroApp.hooks.hook('close', () => telemetry.shutdown());
});
