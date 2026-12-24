package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.identity.clientapi.app.ClientApiService;
import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.plataforma.usuarios.app.UsuarioSistemaService;
import com.lodh8.starter.plataforma.usuarios.domain.UsuarioSistema;
import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class TipoAcessoResolverAdaptersTest {

    private static OAuthUser user(String sub) {
        return new OAuthUser(sub, "Bearer", "token", "starter", "webapp", List.of(), false);
    }

    @Test
    void usuarioSistema_registroNaTabela_resolveComPerfil() {
        var service = mock(UsuarioSistemaService.class);
        var id = UUID.randomUUID();
        when(service.findByIdentityId("sub-1")).thenReturn(Optional.of(
                new UsuarioSistema(id, "sub-1", false, "a@b.com", "Fulano", Status.INATIVO, 3, null, null)
        ));

        var vinculo = new UsuarioSistemaTipoAcessoResolverAdapter(service).resolver(user("sub-1")).orElseThrow();

        assertEquals(TipoAcesso.USUARIO_SISTEMA, vinculo.tipo());
        assertNull(vinculo.relacionadoId());
        assertEquals(id, vinculo.localId());
        assertEquals("Fulano", vinculo.nome());
        assertEquals("a@b.com", vinculo.email());
        assertEquals(Status.INATIVO, vinculo.status());
        assertEquals(3, vinculo.versao());
    }

    @Test
    void usuarioSistema_semRegistro_retornaVazio() {
        var service = mock(UsuarioSistemaService.class);
        when(service.findByIdentityId("sub-1")).thenReturn(Optional.empty());

        assertTrue(new UsuarioSistemaTipoAcessoResolverAdapter(service).resolver(user("sub-1")).isEmpty());
    }

    @Test
    void usuarioSistema_subVazioOuUserNulo_naoConsulta() {
        var service = mock(UsuarioSistemaService.class);
        var resolver = new UsuarioSistemaTipoAcessoResolverAdapter(service);

        assertTrue(resolver.resolver(null).isEmpty());
        assertTrue(resolver.resolver(user(" ")).isEmpty());
        verifyNoInteractions(service);
    }

    @Test
    void clienteSistema_registroNaTabela_resolveTipoETenant() {
        var service = mock(ClientApiService.class);
        var id = UUID.randomUUID();
        when(service.findAcessoByServiceAccountId("sa-1")).thenReturn(Optional.of(
                new ClientApiAcesso(id, "client-uuid", "client-x", "sa-1", TipoAcesso.CLIENTE_SISTEMA, "tenant-1")
        ));

        var vinculo = new ClienteSistemaTipoAcessoResolverAdapter(service).resolver(user("sa-1")).orElseThrow();

        assertEquals(TipoAcesso.CLIENTE_SISTEMA, vinculo.tipo());
        assertEquals("tenant-1", vinculo.relacionadoId());
        assertEquals(id, vinculo.localId());
        assertEquals(Status.ATIVO, vinculo.status());
    }

    @Test
    void clienteSistema_semRegistro_retornaVazio() {
        var service = mock(ClientApiService.class);
        when(service.findAcessoByServiceAccountId("sa-1")).thenReturn(Optional.empty());

        assertTrue(new ClienteSistemaTipoAcessoResolverAdapter(service).resolver(user("sa-1")).isEmpty());
    }

    @Test
    void clienteSistema_subVazioOuUserNulo_naoConsulta() {
        var service = mock(ClientApiService.class);
        var resolver = new ClienteSistemaTipoAcessoResolverAdapter(service);

        assertTrue(resolver.resolver(null).isEmpty());
        assertTrue(resolver.resolver(user("")).isEmpty());
        verifyNoInteractions(service);
    }
}
