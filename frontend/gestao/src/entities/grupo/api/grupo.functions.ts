import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { backend } from '@/shared/api/backend-client.server';
import { sentinelValidator } from '@/shared/api/validation';
import { SISTEMAS, roleMiddleware } from '@/shared/auth';
import { byIdSchema } from '@/shared/model/by-id';

import {
	grupoFilterSchema,
	grupoFormSchema,
	grupoSchema,
	grupoUpdateSchema,
} from '../model/grupo';
import type { Grupo } from '../model/grupo';

const endpoint = '/sistema/grupo';

/** Usado na lista de grupos e no select de grupo do cadastro de usuários. */
export const listGrupos = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(SISTEMAS.GRUPOS, SISTEMAS.USUARIOS)])
	.validator(grupoFilterSchema)
	.handler(async ({ data, context }): Promise<Array<Grupo>> => {
		const rows = await backend(context.accessToken).get<unknown>(
			endpoint,
			data,
		);
		return z.array(grupoSchema).parse(rows ?? []);
	});

export const getGrupo = createServerFn({ method: 'GET' })
	.middleware([roleMiddleware(SISTEMAS.GRUPOS)])
	.validator(byIdSchema)
	.handler(async ({ data, context }): Promise<Grupo> => {
		const row = await backend(context.accessToken).get<unknown>(
			`${endpoint}/${encodeURIComponent(data.id)}`,
		);
		return grupoSchema.parse(row);
	});

export const createGrupo = createServerFn({ method: 'POST' })
	.middleware([roleMiddleware(SISTEMAS.GRUPOS)])
	.validator(sentinelValidator(grupoFormSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).post(endpoint, data);
	});

export const updateGrupo = createServerFn({ method: 'POST' })
	.middleware([roleMiddleware(SISTEMAS.GRUPOS)])
	.validator(sentinelValidator(grupoUpdateSchema))
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).put(
			`${endpoint}/${encodeURIComponent(data.id)}`,
			data.data,
		);
	});

export const deleteGrupo = createServerFn({ method: 'POST' })
	.middleware([roleMiddleware(SISTEMAS.GRUPOS)])
	.validator(byIdSchema)
	.handler(async ({ data, context }) => {
		await backend(context.accessToken).delete(
			`${endpoint}/${encodeURIComponent(data.id)}`,
		);
	});
