package com.lodh8.starter.identity.infra.keycloak;

import com.lodh8.starter.identity.domain.attributes.KeycloakAttributes;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.resource.ClientResource;
import org.keycloak.admin.client.resource.ClientsResource;
import org.keycloak.admin.client.resource.RoleResource;
import org.keycloak.admin.client.resource.RolesResource;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class KeycloakResourceClientTest {

    private ClientsResource clientsResource;

    private KeycloakAttributes attributes;

    private KeycloakResourceClient resourceClient;

    @BeforeEach
    void setUp() {
        clientsResource = mock(ClientsResource.class);
        attributes = new KeycloakAttributes();
        resourceClient = new KeycloakResourceClient(clientsResource, attributes);
    }

    private static ClientRepresentation client(String uuid) {
        var client = new ClientRepresentation();
        client.setId(uuid);
        return client;
    }

    @Test
    void clientId_padraoStarter() {
        assertEquals("starter", resourceClient.clientId());
    }

    @Test
    void uuid_buscaUmaVezECacheia() {
        when(clientsResource.findByClientId("starter")).thenReturn(List.of(client("uuid-1")));

        assertEquals("uuid-1", resourceClient.uuid());
        assertEquals("uuid-1", resourceClient.uuid());

        verify(clientsResource, times(1)).findByClientId("starter");
    }

    @Test
    void uuid_clientInexistente_lancaErro() {
        when(clientsResource.findByClientId("starter")).thenReturn(List.of());

        var ex = assertThrows(IllegalStateException.class, () -> resourceClient.uuid());
        assertTrue(ex.getMessage().contains("starter"));
    }

    @Test
    void uuid_trocaDeClientIdConfigurado_recarrega() {
        when(clientsResource.findByClientId("starter")).thenReturn(List.of(client("uuid-1")));
        when(clientsResource.findByClientId("outro")).thenReturn(List.of(client("uuid-2")));

        assertEquals("uuid-1", resourceClient.uuid());
        attributes.setResourceClientId("outro");
        assertEquals("uuid-2", resourceClient.uuid());
    }

    @Test
    void onRefresh_descartaCache() {
        when(clientsResource.findByClientId("starter")).thenReturn(List.of(client("uuid-1")), List.of(client("uuid-3")));

        assertEquals("uuid-1", resourceClient.uuid());
        resourceClient.onRefresh();
        assertEquals("uuid-3", resourceClient.uuid());
    }

    @Test
    void role_retornaRepresentacaoCompletaDaClientRole() {
        when(clientsResource.findByClientId("starter")).thenReturn(List.of(client("uuid-1")));
        var clientResource = mock(ClientResource.class);
        var rolesResource = mock(RolesResource.class);
        var roleResource = mock(RoleResource.class);
        var representation = new RoleRepresentation("admin", "desc", false);
        when(clientsResource.get("uuid-1")).thenReturn(clientResource);
        when(clientResource.roles()).thenReturn(rolesResource);
        when(rolesResource.get("admin")).thenReturn(roleResource);
        when(roleResource.toRepresentation()).thenReturn(representation);

        assertSame(rolesResource, resourceClient.roles());
        assertSame(representation, resourceClient.role("admin"));
    }
}
