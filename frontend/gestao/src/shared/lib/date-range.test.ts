import { describe, expect, it } from 'vitest';

import { endOfDayIso, startOfDayIso } from './date-range';

describe('date-range', () => {
	it('converte o dia local de São Paulo (UTC-3) em ISO UTC', () => {
		expect(startOfDayIso('2026-03-10')).toBe('2026-03-10T03:00:00.000Z');
		expect(endOfDayIso('2026-03-10')).toBe('2026-03-11T02:59:59.999Z');
	});

	it('respeita o fuso informado', () => {
		expect(startOfDayIso('2026-07-01', 'UTC')).toBe('2026-07-01T00:00:00.000Z');
		expect(startOfDayIso('2026-07-01', 'Europe/Lisbon')).toBe(
			'2026-06-30T23:00:00.000Z',
		);
	});

	it('valor inválido → undefined', () => {
		expect(startOfDayIso('10/03/2026')).toBeUndefined();
	});
});
