package com.lodh8.starter.identity.clientapi.domain;

import com.lodh8.starter.shared.models.enums.TipoAcesso;

/**
 * Client API (service account). Dados do client vêm do Keycloak; {@code tipo}/{@code relacionadoId}
 * vêm da tabela local ({@link ClientApiAcesso}).
 */
public record ClientApi(
        String id,
        String clientId,
        String nome,
        String serviceAccountId,
        TipoAcesso tipo,
        String relacionadoId,
        boolean enabled
) {

    public ClientApi comAcesso(ClientApiAcesso acesso) {
        return new ClientApi(id, clientId, nome, serviceAccountId, acesso.tipo(), acesso.relacionadoId(), enabled);
    }
}
