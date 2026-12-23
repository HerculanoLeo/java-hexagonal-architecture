package com.lodh8.starter.identity.clientapi.app.port;

import com.lodh8.starter.identity.clientapi.domain.ClientApi;
import com.lodh8.starter.identity.clientapi.domain.ClientApiRegister;
import com.lodh8.starter.identity.clientapi.domain.ClientApiUpdate;

import java.util.Optional;

public interface ClientApiProviderPort {
    /**
     * Client no Keycloak, sem {@code tipo}/{@code relacionadoId} (vêm da tabela local).
     */
    Optional<ClientApi> findById(String id);

    boolean existsByClientId(String clientId);

    ClientApi register(ClientApiRegister requestEntity);

    void update(String id, ClientApiUpdate requestEntity);

    void ativar(String id);

    void inativar(String id);

    void delete(String id);

    void regenerateSecret(String id);
}
