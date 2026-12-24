import { describe, expect, it } from 'vitest';

import { groupSessionsBySubject } from './session';
import type { SessionRow } from './session';

function row(id: string, subject: string, lastSeen: string): SessionRow {
	return {
		id,
		subject,
		name: subject.toUpperCase(),
		email: `${subject}@exemplo.com`,
		ipAddress: '10.0.0.1',
		userAgent: 'UA',
		createdAt: new Date('2026-01-01T10:00:00Z'),
		expiresAt: new Date('2026-01-01T18:00:00Z'),
		lastSeenAt: new Date(lastSeen),
	};
}

describe('groupSessionsBySubject', () => {
	it('agrupa por subject e ordena por última atividade (desc)', () => {
		const result = groupSessionsBySubject([
			row('s1', 'ana', '2026-01-01T10:05:00Z'),
			row('s2', 'bia', '2026-01-01T11:00:00Z'),
			row('s3', 'ana', '2026-01-01T12:00:00Z'),
		]);

		expect(result.map((u) => [u.subject, u.sessionCount])).toEqual([
			['ana', 2],
			['bia', 1],
		]);
		expect(result[0].lastActivityAt).toBe('2026-01-01T12:00:00.000Z');
		expect(result[0].sessions.map((s) => s.id)).toEqual(['s3', 's1']);
	});

	it('lista vazia', () => {
		expect(groupSessionsBySubject([])).toEqual([]);
	});
});
