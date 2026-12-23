package com.lodh8.starter.identity.infra.keycloak;

import com.lodh8.starter.identity.domain.attributes.KeycloakAttributes;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.resource.ClientsResource;
import org.keycloak.admin.client.resource.RolesResource;
import org.keycloak.representations.idm.RoleRepresentation;
import org.springframework.cloud.context.scope.refresh.RefreshScopeRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Resource client (client de audiência dono das roles de negócio, {@code api.oauth.keycloak.resource-client-id}).
 * Cacheia o UUID interno por clientId; o cache é descartado em refresh de configuração.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class KeycloakResourceClient {

    private final ClientsResource clientsResource;

    private final KeycloakAttributes attributes;

    private final AtomicReference<Map.Entry<String, String>> uuidCache = new AtomicReference<>();

    public String clientId() {
        return attributes.getResourceClientId();
    }

    public String uuid() {
        var clientId = clientId();
        var cached = uuidCache.get();
        if (cached != null && cached.getKey().equals(clientId)) {
            return cached.getValue();
        }

        log.info("keycloakResourceClient uuid inicio clientId={}", clientId);
        var found = clientsResource.findByClientId(clientId);
        if (found == null || found.isEmpty()) {
            log.error("keycloakResourceClient uuid resultado=nao_encontrado clientId={}", clientId);
            throw new IllegalStateException("resource client não encontrado no Keycloak: " + clientId);
        }
        var uuid = found.getFirst().getId();
        uuidCache.set(Map.entry(clientId, uuid));
        log.info("keycloakResourceClient uuid fim clientId={}", clientId);
        return uuid;
    }

    public RolesResource roles() {
        return clientsResource.get(uuid()).roles();
    }

    public RoleRepresentation role(String name) {
        return roles().get(name).toRepresentation();
    }

    @EventListener(RefreshScopeRefreshedEvent.class)
    public void onRefresh() {
        uuidCache.set(null);
    }

}
