import { z } from 'zod';

import { statusSchema } from '@/shared/model/status';

export const grupoRefSchema = z.object({ id: z.string(), nome: z.string() });

export const usuarioAutenticadoSchema = z.object({
	id: z.string(),
	nome: z.string(),
	email: z.string().nullish(),
	status: statusSchema,
});

export type UsuarioAutenticado = z.infer<typeof usuarioAutenticadoSchema>;
export type GrupoRef = z.infer<typeof grupoRefSchema>;

export interface ViewerProfile extends UsuarioAutenticado {
	grupo: GrupoRef | null;
}

/** `PUT /auth/me` — espelha os validators de nome do backend. */
export const meusDadosSchema = z.object({
	nome: z
		.string()
		.trim()
		.min(1, 'Informe o nome.')
		.min(2, 'nome deve ter ao menos 2 caracteres'),
});

export type MeusDadosInput = z.input<typeof meusDadosSchema>;

/** `PUT /auth/me/senha`. */
export const trocarSenhaSchema = z
	.object({
		senhaAtual: z.string().min(1, 'Informe a senha atual.'),
		novaSenha: z.string().min(1, 'Informe a nova senha.'),
		confirmacaoSenha: z.string().min(1, 'Confirme a nova senha.'),
	})
	.refine((value) => value.novaSenha === value.confirmacaoSenha, {
		path: ['confirmacaoSenha'],
		message: 'Senha e confirmação não são iguais.',
	});

export type TrocarSenhaInput = z.input<typeof trocarSenhaSchema>;
