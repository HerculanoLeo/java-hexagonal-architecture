package com.lodh8.starter.identity.clientapi.app.impl;

import com.lodh8.starter.identity.clientapi.app.ClientApiService;
import com.lodh8.starter.identity.clientapi.app.port.ClientApiProviderPort;
import com.lodh8.starter.identity.clientapi.app.port.ClientApiRepositoryPort;
import com.lodh8.starter.identity.clientapi.domain.ClientApi;
import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.identity.clientapi.domain.ClientApiRegister;
import com.lodh8.starter.identity.clientapi.domain.ClientApiUpdate;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAcessoAlteradoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAtivadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiCriadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiInativadoEvent;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiSecretRecriadaEvent;
import com.lodh8.starter.shared.events.app.EventPublisherPort;
import com.lodh8.starter.shared.exceptions.ConflictException;
import com.lodh8.starter.shared.exceptions.NotFoundException;
import com.lodh8.starter.shared.utils.IdentificadorLog;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ClientApiServiceImpl implements ClientApiService {

    private final ClientApiProviderPort clientApiProvider;

    private final ClientApiRepositoryPort clientApiRepository;

    private final EventPublisherPort events;

    @Override
    public Optional<ClientApi> findById(String id) {
        log.info("clientApi findById id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi findById id={}", id);
        var result = clientApiProvider.findById(id)
                .map(client -> clientApiRepository.findByIdClient(id).map(client::comAcesso).orElse(client));
        if (result.isEmpty()) {
            log.warn("clientApi findById id={} resultado=nao_encontrado", IdentificadorLog.mascarar(id));
        }
        return result;
    }

    @Override
    public Optional<ClientApiAcesso> findAcessoByServiceAccountId(String serviceAccountId) {
        log.info("clientApi findAcessoByServiceAccountId inicio serviceAccountId={}", IdentificadorLog.mascarar(serviceAccountId));
        log.debug("clientApi findAcessoByServiceAccountId inicio serviceAccountId={}", serviceAccountId);
        var result = clientApiRepository.findByServiceAccountId(serviceAccountId);
        log.info(
                "clientApi findAcessoByServiceAccountId fim serviceAccountId={} resultado={}",
                IdentificadorLog.mascarar(serviceAccountId),
                result.isPresent() ? "ok" : "nao_encontrado"
        );
        return result;
    }

    @Override
    @Transactional(rollbackFor = Throwable.class)
    public ClientApi register(ClientApiRegister requestEntity) {
        log.info("clientApi register inicio clientId={}", IdentificadorLog.mascarar(requestEntity.clientId()));
        log.debug("clientApi register inicio clientId={} tipo={}", requestEntity.clientId(), requestEntity.tipo());
        if (this.clientApiProvider.existsByClientId(requestEntity.clientId())) {
            log.warn("clientApi register conflito clientId={}", IdentificadorLog.mascarar(requestEntity.clientId()));
            throw new ConflictException("client api já cadastrado com esse clientId");
        }

        var client = this.clientApiProvider.register(requestEntity);

        ClientApiAcesso acesso;
        try {
            acesso = this.clientApiRepository.register(new ClientApiAcesso(
                    null,
                    client.id(),
                    client.clientId(),
                    client.serviceAccountId(),
                    requestEntity.tipo(),
                    null
            ));
        } catch (RuntimeException ex) {
            log.error("clientApi register erro_persistencia id={} compensacao=delete_keycloak", IdentificadorLog.mascarar(client.id()), ex);
            this.clientApiProvider.delete(client.id());
            throw ex;
        }

        var clientApi = client.comAcesso(acesso);
        events.publishEvent(new ClientApiCriadoEvent(clientApi));

        log.info("clientApi register fim id={}", IdentificadorLog.mascarar(clientApi.id()));
        log.debug("clientApi register fim id={} clientId={}", clientApi.id(), clientApi.clientId());
        return clientApi;
    }

    @Override
    public void update(String id, ClientApiUpdate requestEntity) {
        log.info("clientApi update inicio id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi update inicio id={}", id);
        this.clientApiProvider.update(id, requestEntity);
        log.info("clientApi update fim id={}", IdentificadorLog.mascarar(id));
    }

    @Override
    @Transactional(rollbackFor = Throwable.class)
    public void updateRelacionadoId(String id, String relacionadoId) {
        log.info(
                "clientApi updateRelacionadoId id={} relacionadoId={}",
                IdentificadorLog.mascarar(id),
                IdentificadorLog.mascarar(relacionadoId)
        );
        log.debug("clientApi updateRelacionadoId id={} relacionadoId={}", id, relacionadoId);
        var acesso = this.clientApiRepository.findByIdClient(id)
                .orElseThrow(() -> {
                    log.warn("clientApi updateRelacionadoId id={} resultado=nao_encontrado", IdentificadorLog.mascarar(id));
                    return new NotFoundException("client api não encontrado");
                });
        this.clientApiRepository.updateRelacionadoId(id, relacionadoId);
        events.publishEvent(new ClientApiAcessoAlteradoEvent(id, acesso.serviceAccountId()));
        log.info("clientApi updateRelacionadoId fim id={}", IdentificadorLog.mascarar(id));
    }

    @Override
    public void ativar(String id) {
        log.info("clientApi ativar inicio id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi ativar inicio id={}", id);
        this.clientApiProvider.ativar(id);
        events.publishEvent(new ClientApiAtivadoEvent(id));
        log.info("clientApi ativar fim id={}", IdentificadorLog.mascarar(id));
    }

    @Override
    public void inativar(String id) {
        log.info("clientApi inativar inicio id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi inativar inicio id={}", id);
        this.clientApiProvider.inativar(id);
        events.publishEvent(new ClientApiInativadoEvent(id));
        publishAcessoAlterado(id);
        log.info("clientApi inativar fim id={}", IdentificadorLog.mascarar(id));
    }

    @Override
    @Transactional(rollbackFor = Throwable.class)
    public void delete(String id) {
        log.info("clientApi delete inicio id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi delete inicio id={}", id);
        var acesso = this.clientApiRepository.findByIdClient(id);
        this.clientApiRepository.deleteByIdClient(id);
        this.clientApiProvider.delete(id);
        acesso.ifPresent(a -> events.publishEvent(new ClientApiAcessoAlteradoEvent(id, a.serviceAccountId())));
        log.info("clientApi delete fim id={}", IdentificadorLog.mascarar(id));
    }

    @Override
    public void regenerateSecret(String id) {
        log.info("clientApi regenerateSecret inicio id={}", IdentificadorLog.mascarar(id));
        log.debug("clientApi regenerateSecret inicio id={}", id);
        this.clientApiProvider.regenerateSecret(id);
        events.publishEvent(new ClientApiSecretRecriadaEvent(id));
        log.info("clientApi regenerateSecret fim id={}", IdentificadorLog.mascarar(id));
    }

    private void publishAcessoAlterado(String id) {
        this.clientApiRepository.findByIdClient(id)
                .ifPresent(a -> events.publishEvent(new ClientApiAcessoAlteradoEvent(id, a.serviceAccountId())));
    }
}
