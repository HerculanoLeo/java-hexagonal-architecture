package com.lodh8.starter.identity.usuario.domain;

import com.lodh8.starter.shared.models.enums.TipoAcesso;

/**
 * @param tipo tipo de acesso do cadastro de origem; usado só para decidir a admin role. Não é gravado no Keycloak:
 *             o vínculo do usuário com o tipo fica na tabela local de cada tipo.
 */
public record UsuarioRegister(
        boolean enabled,
        boolean main,
        boolean emailVerified,
        TipoAcesso tipo,
        String nome,
        String email,
        String senha,
        String grupoId,
        RedirectAction redirectAction
) {
    public UsuarioRegister(
            boolean enabled,
            boolean main,
            boolean emailVerified,
            String nome,
            String email,
            TipoAcesso tipo,
            String gruposId,
            RedirectAction redirectAction
    ) {
        this(enabled, main, emailVerified, tipo, nome, email, null, gruposId, redirectAction);
    }
}
