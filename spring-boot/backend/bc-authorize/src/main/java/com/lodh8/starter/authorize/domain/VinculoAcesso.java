package com.lodh8.starter.authorize.domain;

import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;

import java.util.UUID;

/**
 * Vínculo local de uma identidade ({@code sub}) com um tipo de acesso, decidido pelo backend a partir da
 * tabela do tipo. Perfil ({@code nome}, {@code email}, ...) é opcional e só vem quando a tabela o possui.
 *
 * @param localId id do registro na tabela do tipo (ex.: {@code tb_sistema_usuario.id}).
 */
public record VinculoAcesso(
        TipoAcesso tipo,
        String relacionadoId,
        UUID localId,
        String nome,
        String email,
        Status status,
        Integer versao
) {

    public VinculoAcesso(TipoAcesso tipo, String relacionadoId, UUID localId) {
        this(tipo, relacionadoId, localId, null, null, Status.ATIVO, 0);
    }

}
