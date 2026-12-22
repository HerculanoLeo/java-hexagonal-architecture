import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { isApiStatus } from '@/shared/api/api-error';
import { backend } from '@/shared/api/backend-client.server';
import { sentinelValidator } from '@/shared/api/validation';
import { SISTEMAS, roleMiddleware } from '@/shared/auth';
import { byIdSchema } from '@/shared/model/by-id';

import {
	usuarioCreateSchema,
	usuarioFilterSchema,
	usuarioGrupoSchema,
	usuarioSchema,
	usuarioUpdateRequestSchema,
} from '../model/usuario';
import type { Usuario, UsuarioDetalhe } from '../model/usuario';

const endpoint = '/sistema/usuario';
const usuariosRole = roleMiddleware(SISTEMAS.USUARIOS);

const byId = (id: string, suffix = '') =>
	`${endpoint}/${encodeURIComponent(id)}${suffix}`;

export const listUsuarios = createServerFn({ method: 'GET' })
	.middleware([usuariosRole])
	.validator(usuarioFilterSchema)
	.handler(async ({ data, context }): Promise<Array<Usuario>> => {
		const rows = await backend(context.accessToken).get<unknown>(
			endpoint,
			data,
		);
		return z.array(usuarioSchema).parse(rows ?? []);
	});

export const getUsuario = createServerFn({ method: 'GET' })
	.middleware([usuariosRole])
	.validator(byIdSchema)
	.handler(async ({ data, context }): Promise<UsuarioDetalhe> => {
		const api = backend(context.accessToken);
		const [usuario, grupo] = await Promise.all([
			api.get<unknown>(byId(data.id)),
			api.get<unknown>(byId(data.id, '/grupo')).catch((error: unknown) => {
				if (isApiStatus(error, 404, 204)) return null;
				throw error;
			}),
		]);
		const parsedGrupo = grupo ? usuarioGrupoSchema.safeParse(grupo) : undefined;
		return {
			...usuarioSchema.parse(usuario),
			grupoAtual: parsedGrupo?.success ? parsedGrupo.data : null,
		};
	});

export const createUsuario = createServerFn({ method: 'POST' })
	.middleware([usuariosRole])
	.validator(sentinelValidator(usuarioCreateSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).post(endpoint, data);
	});

export const updateUsuario = createServerFn({ method: 'POST' })
	.middleware([usuariosRole])
	.validator(sentinelValidator(usuarioUpdateRequestSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put(byId(data.id), data.data);
	});

export const ativarUsuario = createServerFn({ method: 'POST' })
	.middleware([usuariosRole])
	.validator(byIdSchema)
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put(byId(data.id, '/ativar'));
	});

export const inativarUsuario = createServerFn({ method: 'POST' })
	.middleware([usuariosRole])
	.validator(byIdSchema)
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).delete(byId(data.id, '/inativar'));
	});

export const resetSenhaUsuario = createServerFn({ method: 'POST' })
	.middleware([usuariosRole])
	.validator(byIdSchema)
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put(byId(data.id, '/reset-password'));
	});
