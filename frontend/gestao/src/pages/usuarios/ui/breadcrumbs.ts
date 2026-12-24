import type { Breadcrumb } from '@/widgets/content-layout';

export const usuariosBreadcrumbs: Array<Breadcrumb> = [
	{ label: 'Início', to: '/' },
	{ label: 'Administração' },
	{ label: 'Acesso' },
	{ label: 'Usuários', to: '/administracao/acesso/usuarios' },
];
