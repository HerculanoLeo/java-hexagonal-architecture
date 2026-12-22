import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiHttpError } from '@/shared/api/api-error';
import { appToast } from '@/shared/lib/toast';

import {
	INVALID_FORM_MESSAGE,
	OPERATION_FAILED_MESSAGE,
	clearServerError,
	mapServerErrors,
} from './map-server-errors';

vi.mock('@/shared/lib/toast', () => ({
	appToast: { atencao: vi.fn(), falha: vi.fn() },
}));

type Meta = {
	errorMap?: Record<string, unknown>;
	errorSourceMap?: Record<string, unknown>;
};

function fakeForm(fields: Array<string>) {
	const metas: Record<string, Meta> = Object.fromEntries(
		fields.map((f) => [f, {}]),
	);
	return {
		metas,
		api: {
			fieldInfo: Object.fromEntries(fields.map((f) => [f, {}])),
			setFieldMeta: (field: never, updater: never) => {
				const name = field as string;
				metas[name] = (updater as (meta: Meta) => Meta)(metas[name]);
			},
		},
	};
}

describe('mapServerErrors', () => {
	beforeEach(() => vi.clearAllMocks());

	it('mapeia errors[] para errorMap.onServer dos campos conhecidos', () => {
		const form = fakeForm(['nome', 'email']);
		const error = new ApiHttpError(400, {
			errors: [
				{ fieldName: 'nome', messages: ['nome é obrigatório', 'curto'] },
			],
		});

		mapServerErrors(error, form.api);

		expect(form.metas.nome.errorMap?.onServer).toBe(
			'nome é obrigatório\ncurto',
		);
		expect(form.metas.email.errorMap).toBeUndefined();
		expect(appToast.atencao).toHaveBeenCalledWith({
			title: INVALID_FORM_MESSAGE,
			description: undefined,
		});
	});

	it('usa fieldMap e manda campos desconhecidos para o toast', () => {
		const form = fakeForm(['grupoId']);
		const error = new ApiHttpError(400, {
			errors: [
				{ fieldName: 'grupo', messages: ['grupo é obrigatório'] },
				{ fieldName: 'outro', messages: ['mensagem órfã'] },
			],
		});

		mapServerErrors(error, form.api, { fieldMap: { grupo: 'grupoId' } });

		expect(form.metas.grupoId.errorMap?.onServer).toBe('grupo é obrigatório');
		expect(appToast.atencao).toHaveBeenCalledWith({
			title: INVALID_FORM_MESSAGE,
			description: 'mensagem órfã',
		});
	});

	it('400 sem errors[] → toast de atenção com a mensagem do backend', () => {
		mapServerErrors(
			new ApiHttpError(400, { message: 'E-mail já cadastrado' }),
			undefined,
		);
		expect(appToast.atencao).toHaveBeenCalledWith('E-mail já cadastrado');
	});

	it('5xx → toast de falha com uid', () => {
		mapServerErrors(
			new ApiHttpError(500, { message: 'Erro', uid: 'u-1' }),
			undefined,
		);
		expect(appToast.falha).toHaveBeenCalledWith({
			title: OPERATION_FAILED_MESSAGE,
			description: 'Erro — Código: u-1',
		});
	});

	it('erro desconhecido → toast de falha', () => {
		mapServerErrors(new Error('boom'), undefined);
		expect(appToast.falha).toHaveBeenCalledWith({
			title: OPERATION_FAILED_MESSAGE,
			description: 'boom',
		});
	});
});

describe('clearServerError', () => {
	it('remove apenas o erro do servidor', () => {
		const meta = {
			errorMap: { onServer: 'x', onDynamic: 'y' },
			errorSourceMap: { onServer: 'form', onDynamic: 'form' },
		};
		expect(clearServerError(meta)).toEqual({
			errorMap: { onDynamic: 'y' },
			errorSourceMap: { onDynamic: 'form' },
		});
	});

	it('mantém a mesma referência quando não há erro do servidor', () => {
		const meta = { errorMap: { onDynamic: 'y' } };
		expect(clearServerError(meta)).toBe(meta);
	});
});
