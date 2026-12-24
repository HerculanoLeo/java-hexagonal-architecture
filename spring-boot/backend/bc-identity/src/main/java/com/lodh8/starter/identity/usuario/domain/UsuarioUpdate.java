package com.lodh8.starter.identity.usuario.domain;

import com.lodh8.starter.shared.models.enums.TipoAcesso;

/**
 * @param tipo tipo de acesso do cadastro de origem; usado só para decidir a admin role quando {@code main} muda.
 */
public record UsuarioUpdate(
        boolean main,
        String nome,
        String email,
        String grupoId,
        TipoAcesso tipo
) {
}
