import { describe, expect, it } from 'vitest';

import { filterAssignableRoles, roleLabel, roleLabelByName } from './role';

const roles = [
	{ id: '1', nome: 'admin', descricao: 'Administrador' },
	{ id: '2', nome: 'usuarios', descricao: 'Usuários' },
	{ id: '3', nome: 'grupos', descricao: ' ' },
];

describe('role', () => {
	it('admin não é atribuível a grupos', () => {
		expect(filterAssignableRoles(roles).map((role) => role.nome)).toEqual([
			'usuarios',
			'grupos',
		]);
	});

	it('rótulo: descrição → nome', () => {
		expect(roleLabel(roles[1])).toBe('Usuários');
		expect(roleLabel(roles[2])).toBe('grupos');
		expect(roleLabelByName('usuarios', roles)).toBe('Usuários');
		expect(roleLabelByName('desconhecida', roles)).toBe('desconhecida');
	});
});
