package com.lodh8.starter.identity.roles.infra.keycloak;

import com.lodh8.starter.identity.infra.keycloak.KeycloakResourceClient;
import com.lodh8.starter.identity.roles.domain.Role;
import com.lodh8.starter.identity.roles.infra.mapper.RoleMapper;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.keycloak.admin.client.resource.RolesResource;
import org.keycloak.representations.idm.RoleRepresentation;

import java.util.Collection;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RoleKeycloakAdapterTest {

    private RolesResource clientRolesResource;

    private RoleMapper roleMapper;

    private RoleKeycloakAdapter adapter;

    @BeforeEach
    public void setUp() {
        var resourceClient = mock(KeycloakResourceClient.class);
        this.clientRolesResource = mock(RolesResource.class);
        when(resourceClient.roles()).thenReturn(this.clientRolesResource);
        this.roleMapper = mock(RoleMapper.class);
        this.adapter = spy(new RoleKeycloakAdapter(resourceClient, this.roleMapper));
    }

    private static RoleRepresentation clientRole(String name) {
        var role = new RoleRepresentation();
        role.setName(name);
        role.setClientRole(true);
        return role;
    }

    @Test
    public void findAll_retornaTodasAsClientRolesDoResourceClient() {
        var usuarios = clientRole("usuarios");
        var grupos = clientRole("grupos");
        when(this.clientRolesResource.list(false)).thenReturn(List.of(usuarios, grupos));

        Role roleUsuarios = mock(Role.class);
        Role roleGrupos = mock(Role.class);
        when(this.roleMapper.dto(usuarios)).thenReturn(roleUsuarios);
        when(this.roleMapper.dto(grupos)).thenReturn(roleGrupos);

        Collection<Role> result = this.adapter.findAll();

        assertEquals(List.of(roleUsuarios, roleGrupos), result);
        verify(this.clientRolesResource, times(1)).list(false);
    }

    @Test
    public void findAllByTipo_filtraPeloTipo() {
        Role roleClienteSistema = mock(Role.class);
        when(roleClienteSistema.tipo()).thenReturn(TipoAcesso.CLIENTE_SISTEMA);

        Role roleUsuarioSistema1 = mock(Role.class);
        when(roleUsuarioSistema1.tipo()).thenReturn(TipoAcesso.USUARIO_SISTEMA);

        Role roleUsuarioSistema2 = mock(Role.class);
        when(roleUsuarioSistema2.tipo()).thenReturn(TipoAcesso.USUARIO_SISTEMA);

        doReturn(List.of(roleClienteSistema, roleUsuarioSistema1, roleUsuarioSistema2)).when(this.adapter).findAll();

        Collection<Role> result = this.adapter.findAllByTipo(TipoAcesso.USUARIO_SISTEMA);

        assertEquals(2, result.size());
        assertTrue(result.contains(roleUsuarioSistema1));
        assertTrue(result.contains(roleUsuarioSistema2));
        assertFalse(result.contains(roleClienteSistema));
    }

    @Test
    public void getRoles_leDoResourceClientComRepresentacaoCompleta() {
        var roles = List.of(clientRole("admin"));
        when(this.clientRolesResource.list(false)).thenReturn(roles);

        assertEquals(roles, this.adapter.getRoles());
        verify(this.roleMapper, never()).dto(any());
    }

}
