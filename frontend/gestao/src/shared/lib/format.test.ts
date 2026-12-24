import { describe, expect, it } from 'vitest';

import {
	formatDate,
	formatDateTime,
	formatDocumentTitle,
	getInitials,
} from './format';

describe('format', () => {
	it('formata datas no fuso informado', () => {
		const iso = '2026-03-10T02:30:00.000Z';
		expect(formatDate(iso, 'America/Sao_Paulo')).toBe('09/03/2026');
		expect(formatDateTime(iso, 'America/Sao_Paulo')).toBe('09/03/2026 23:30');
		expect(formatDateTime(iso, 'UTC')).toBe('10/03/2026 02:30');
	});

	it('vazio para ausente/inválido', () => {
		expect(formatDate(null)).toBe('');
		expect(formatDateTime('nao-e-data')).toBe('');
	});

	it('iniciais e título do documento', () => {
		expect(getInitials('maria da silva')).toBe('MS');
		expect(getInitials('')).toBe('?');
		expect(formatDocumentTitle('Usuários', 'Starter')).toBe(
			'Usuários · Starter',
		);
		expect(formatDocumentTitle('  ', 'Starter')).toBe('Starter');
	});
});
