package com.lodh8.starter.identity.clientapi.app.port;

import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;

import java.util.Optional;

public interface ClientApiRepositoryPort {
    Optional<ClientApiAcesso> findByIdClient(String idClient);

    Optional<ClientApiAcesso> findByServiceAccountId(String serviceAccountId);

    ClientApiAcesso register(ClientApiAcesso acesso);

    void updateRelacionadoId(String idClient, String relacionadoId);

    void deleteByIdClient(String idClient);
}
