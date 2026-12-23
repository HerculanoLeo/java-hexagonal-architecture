package com.lodh8.starter.identity.clientapi.infra.persistence;

import com.lodh8.starter.identity.clientapi.app.port.ClientApiRepositoryPort;
import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.identity.clientapi.infra.mapper.ClientApiAcessoMapper;
import com.lodh8.starter.shared.exceptions.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ClientApiRepositoryAdapter implements ClientApiRepositoryPort {

    private final ClientApiEntityRepository repository;

    private final ClientApiAcessoMapper mapper;

    @Override
    public Optional<ClientApiAcesso> findByIdClient(String idClient) {
        if (StringUtils.isBlank(idClient)) {
            return Optional.empty();
        }
        return this.repository.findByIdClient(idClient).map(this.mapper::domain);
    }

    @Override
    public Optional<ClientApiAcesso> findByServiceAccountId(String serviceAccountId) {
        if (StringUtils.isBlank(serviceAccountId)) {
            return Optional.empty();
        }
        return this.repository.findByIdServiceAccount(serviceAccountId).map(this.mapper::domain);
    }

    @Override
    public ClientApiAcesso register(ClientApiAcesso acesso) {
        var entity = this.repository.save(this.mapper.entity(acesso));
        return this.mapper.domain(entity);
    }

    @Override
    @Transactional(rollbackFor = Throwable.class)
    public void updateRelacionadoId(String idClient, String relacionadoId) {
        var entity = this.repository.findByIdClient(idClient)
                .orElseThrow(() -> new NotFoundException("client api não encontrado"));
        entity.setIdRelacionado(StringUtils.trimToNull(relacionadoId));
        this.repository.save(entity);
    }

    @Override
    @Transactional(rollbackFor = Throwable.class)
    public void deleteByIdClient(String idClient) {
        this.repository.deleteByIdClient(idClient);
    }

}
