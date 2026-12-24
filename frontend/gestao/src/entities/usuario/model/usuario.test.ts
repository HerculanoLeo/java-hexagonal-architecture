import { describe, expect, it } from 'vitest';

import { Status } from '@/shared/model/status';

import {
	USUARIO_SEM_GRUPO_VALUE,
	grupoIdFormValue,
	toUsuarioCreateInput,
	toUsuarioUpdateInput,
	usuarioCreateFormSchema,
	usuarioCreateSchema,
	usuarioSchema,
	usuarioSearchSchema,
	usuarioUpdateFormSchema,
	usuarioUpdateSchema,
} from './usuario';

function messagesByField(result: {
	success: boolean;
	error?: { issues: Array<{ path: Array<PropertyKey>; message: string }> };
}) {
	const map: Record<string, Array<string>> = {};
	for (const issue of result.error?.issues ?? []) {
		const key = issue.path.join('.');
		(map[key] ??= []).push(issue.message);
	}
	return map;
}

describe('usuario', () => {
	const baseForm = {
		nome: 'Ana Maria',
		email: ' ANA@Exemplo.com ',
		grupoId: 'g1',
		senha: '',
		main: false,
	};

	it('valida o cadastro com as mensagens do SentinelFlow', () => {
		const result = usuarioCreateFormSchema.safeParse({
			...baseForm,
			nome: 'A',
			email: 'x',
			grupoId: '',
		});
		expect(messagesByField(result)).toEqual({
			nome: ['nome deve ter ao menos 2 caracteres'],
			email: ['e-mail inválido'],
			grupoId: ['grupo é obrigatório'],
		});
		expect(
			messagesByField(
				usuarioCreateFormSchema.safeParse({
					...baseForm,
					nome: ' ',
					email: '',
				}),
			),
		).toMatchObject({
			nome: ['nome é obrigatório', 'nome deve ter ao menos 2 caracteres'],
			email: ['e-mail é obrigatório'],
		});
	});

	it('principal pode ficar sem grupo (valor sentinela)', () => {
		expect(
			usuarioCreateFormSchema.safeParse({
				...baseForm,
				main: true,
				grupoId: USUARIO_SEM_GRUPO_VALUE,
			}).success,
		).toBe(true);
		expect(
			usuarioCreateFormSchema.safeParse({
				...baseForm,
				main: false,
				grupoId: USUARIO_SEM_GRUPO_VALUE,
			}).success,
		).toBe(false);
	});

	it('payload de cadastro omite grupo/senha vazios e normaliza e-mail', () => {
		const input = toUsuarioCreateInput({
			...baseForm,
			main: true,
			grupoId: USUARIO_SEM_GRUPO_VALUE,
		});
		expect(input).toEqual({
			nome: 'Ana Maria',
			email: 'ana@exemplo.com',
			main: true,
		});
		expect(usuarioCreateSchema.parse(input)).toEqual(input);
		expect(
			toUsuarioCreateInput({ ...baseForm, senha: ' s3nh@ ' }),
		).toMatchObject({ grupoId: 'g1', senha: 's3nh@' });
	});

	it('edição: principal sem grupo envia grupoId vazio (remove grupos no IdP)', () => {
		expect(
			toUsuarioUpdateInput({
				nome: 'Ana',
				grupoId: USUARIO_SEM_GRUPO_VALUE,
				main: true,
			}),
		).toEqual({
			nome: 'Ana',
			main: true,
			grupoId: '',
		});
		expect(
			toUsuarioUpdateInput({ nome: 'Ana', grupoId: 'g2', main: false }),
		).toEqual({
			nome: 'Ana',
			main: false,
			grupoId: 'g2',
		});
		expect(
			usuarioUpdateSchema.safeParse({ nome: 'Ana', main: false, grupoId: '' })
				.success,
		).toBe(false);
		expect(
			usuarioUpdateFormSchema.safeParse({
				nome: 'Ana',
				main: true,
				grupoId: USUARIO_SEM_GRUPO_VALUE,
			}).success,
		).toBe(true);
	});

	it('valor inicial do select de grupo', () => {
		expect(grupoIdFormValue('g1', false)).toBe('g1');
		expect(grupoIdFormValue(null, true)).toBe(USUARIO_SEM_GRUPO_VALUE);
		expect(grupoIdFormValue(undefined, false)).toBe('');
	});

	it('DTO: main ausente → false', () => {
		expect(
			usuarioSchema.parse({
				id: '1',
				email: 'a@b.c',
				nome: 'A',
				status: Status.ATIVO,
			}).main,
		).toBe(false);
	});

	it('search params inválidos são descartados', () => {
		expect(
			usuarioSearchSchema.parse({
				status: 'X',
				sort: 'email',
				order: 'up',
				page: '-1',
				nome: 'Ana',
			}),
		).toEqual({
			nome: 'Ana',
			email: undefined,
			status: undefined,
			page: undefined,
			sort: undefined,
			order: undefined,
		});
	});
});
