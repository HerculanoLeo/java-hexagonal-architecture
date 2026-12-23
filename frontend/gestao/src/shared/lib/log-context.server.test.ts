// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
	getLogContext,
	resolveRequestId,
	runWithLogContext,
	setLogUsuario,
} from './log-context.server';

const UUID =
	/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('log context', () => {
	it('fora de request não há contexto e setLogUsuario é no-op', () => {
		expect(getLogContext()).toBeUndefined();
		setLogUsuario('fulano');
		expect(getLogContext()).toBeUndefined();
	});

	it('propaga o contexto por continuações assíncronas', async () => {
		await runWithLogContext({ uid: 'req-1' }, async () => {
			await new Promise((resolve) => setTimeout(resolve, 1));
			expect(getLogContext()).toEqual({ uid: 'req-1' });
		});
		expect(getLogContext()).toBeUndefined();
	});

	it('isola requests concorrentes', async () => {
		const seen = await Promise.all(
			['a', 'b', 'c'].map((uid) =>
				runWithLogContext({ uid }, async () => {
					setLogUsuario(`user-${uid}`);
					await new Promise((resolve) => setTimeout(resolve, 5));
					return getLogContext();
				}),
			),
		);
		expect(seen).toEqual([
			{ uid: 'a', usuario: 'user-a' },
			{ uid: 'b', usuario: 'user-b' },
			{ uid: 'c', usuario: 'user-c' },
		]);
	});

	it('setLogUsuario atualiza e remove (blank) o usuário do request', () => {
		runWithLogContext({ uid: 'req-1' }, () => {
			setLogUsuario(' fulano ');
			expect(getLogContext()?.usuario).toBe('fulano');
			setLogUsuario('  ');
			expect(getLogContext()).toEqual({ uid: 'req-1' });
		});
	});

	it('não altera o objeto passado para runWithLogContext', () => {
		const initial = { uid: 'req-1' };
		runWithLogContext(initial, () => setLogUsuario('fulano'));
		expect(initial).toEqual({ uid: 'req-1' });
	});
});

describe('resolveRequestId', () => {
	it('reaproveita X-Request-Id válido', () => {
		expect(resolveRequestId(' abc-123_x.y:z ')).toBe('abc-123_x.y:z');
	});

	it('gera UUID quando ausente ou inseguro para log', () => {
		expect(resolveRequestId(null)).toMatch(UUID);
		expect(resolveRequestId('')).toMatch(UUID);
		expect(resolveRequestId('a b')).toMatch(UUID);
		expect(resolveRequestId('x\nuid=forjado')).toMatch(UUID);
		expect(resolveRequestId('x'.repeat(129))).toMatch(UUID);
	});
});
