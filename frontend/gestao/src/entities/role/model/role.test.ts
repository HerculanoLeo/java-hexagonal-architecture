import { describe, expect, it } from 'vitest';

import { filterAssignableRoles, roleLabel, roleLabelByName } from './role';

const roles = [
	{ id: '1', nome: 'admin-sistemas', descricao: 'Administrador' },
	{ id: '2', nome: 'usuarios-sistemas', descricao: 'Usuários' },
	{ id: '3', nome: 'grupos-sistemas', descricao: ' ' },
];

describe('role', () => {
	it('admin-sistemas não é atribuível a grupos', () => {
		expect(filterAssignableRoles(roles).map((role) => role.nome)).toEqual([
			'usuarios-sistemas',
			'grupos-sistemas',
		]);
	});

	it('rótulo: descrição → nome', () => {
		expect(roleLabel(roles[1])).toBe('Usuários');
		expect(roleLabel(roles[2])).toBe('grupos-sistemas');
		expect(roleLabelByName('usuarios-sistemas', roles)).toBe('Usuários');
		expect(roleLabelByName('desconhecida', roles)).toBe('desconhecida');
	});
});
