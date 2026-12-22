import { createServerFn } from '@tanstack/react-start';

import { isApiStatus } from '@/shared/api/api-error';
import { backend } from '@/shared/api/backend-client.server';
import { sentinelValidator } from '@/shared/api/validation';
import { authMiddleware } from '@/shared/auth';

import {
	grupoRefSchema,
	meusDadosSchema,
	trocarSenhaSchema,
	usuarioAutenticadoSchema,
} from '../model/viewer';
import type { ViewerProfile } from '../model/viewer';

/** `me` + `grupo` em paralelo; grupo 404/204 → sem grupo. */
export const getViewerProfile = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.handler(async ({ context }): Promise<ViewerProfile> => {
		const api = backend(context.accessToken);
		const [me, grupo] = await Promise.all([
			api.get<unknown>('/auth/me'),
			api.get<unknown>('/auth/grupo').catch((error: unknown) => {
				if (isApiStatus(error, 404, 204)) return null;
				throw error;
			}),
		]);
		const parsedGrupo = grupo ? grupoRefSchema.safeParse(grupo) : undefined;
		return {
			...usuarioAutenticadoSchema.parse(me),
			grupo: parsedGrupo?.success ? parsedGrupo.data : null,
		};
	});

export const updateMeusDados = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(sentinelValidator(meusDadosSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put('/auth/me', data);
	});

export const trocarSenha = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(sentinelValidator(trocarSenhaSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put('/auth/me/senha', data);
	});
