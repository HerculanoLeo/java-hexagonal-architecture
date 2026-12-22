import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { backend } from '@/shared/api/backend-client.server';
import { SISTEMAS, roleMiddleware } from '@/shared/auth';
import { getServerEnv } from '@/shared/config/env.server';
import { endOfDayIso, startOfDayIso } from '@/shared/lib/date-range';

import {
	historicoLoginFilterSchema,
	historicoLoginSchema,
} from '../model/historico-login';
import type { HistoricoLogin } from '../model/historico-login';

export const listHistoricoLogins = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(SISTEMAS.SEGURANCA_HISTORICO_LOGINS)])
	.validator(historicoLoginFilterSchema)
	.handler(async ({ data, context }): Promise<Array<HistoricoLogin>> => {
		const timeZone = getServerEnv().APP_TIME_ZONE;
		const rows = await backend(context.accessToken).get<unknown>(
			'/seguranca/historico-logins',
			{
				dataEventoDe: data.de ? startOfDayIso(data.de, timeZone) : undefined,
				dataEventoAte: data.ate ? endOfDayIso(data.ate, timeZone) : undefined,
				email: data.email,
				tipo: data.tipo,
				relacionadoId: data.relacionadoId,
			},
		);
		return z.array(historicoLoginSchema).parse(rows ?? []);
	});
