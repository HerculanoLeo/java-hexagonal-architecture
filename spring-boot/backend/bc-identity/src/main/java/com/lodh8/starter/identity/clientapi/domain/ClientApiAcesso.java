package com.lodh8.starter.identity.clientapi.domain;

import com.lodh8.starter.shared.models.enums.TipoAcesso;

import java.util.UUID;

/**
 * Vínculo local ({@code identity.tb_client_api}) de um client API com tipo de acesso e tenant.
 *
 * @param idClient         UUID interno do client no Keycloak.
 * @param serviceAccountId id do usuário de service account ({@code sub} do token client_credentials).
 */
public record ClientApiAcesso(
        UUID id,
        String idClient,
        String clientId,
        String serviceAccountId,
        TipoAcesso tipo,
        String relacionadoId
) {
}
