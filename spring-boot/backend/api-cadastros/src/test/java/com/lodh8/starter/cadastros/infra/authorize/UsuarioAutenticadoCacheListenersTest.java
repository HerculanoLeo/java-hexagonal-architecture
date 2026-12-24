package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.UsuarioAutenticadoProviderService;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAcessoAlteradoEvent;
import com.lodh8.starter.identity.usuario.domain.events.UsuarioAtivadoEvent;
import com.lodh8.starter.identity.usuario.domain.events.UsuarioInativadoEvent;
import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.*;

class UsuarioAutenticadoCacheListenersTest {

    private final UsuarioAutenticadoProviderService provider = mock(UsuarioAutenticadoProviderService.class);

    private final UsuarioAutenticadoCacheListeners listeners = new UsuarioAutenticadoCacheListeners(provider);

    @Test
    void acessoDoClientAlterado_evictaServiceAccount() {
        listeners.onClientApiAcessoAlteradoEvent(new ClientApiAcessoAlteradoEvent("client-uuid", "sa-1"));

        verify(provider).evict("sa-1");
    }

    @Test
    void usuarioAtivadoOuInativado_evictaIdentidade() {
        listeners.onUsuarioAtivadoEvent(new UsuarioAtivadoEvent("sub-1"));
        listeners.onUsuarioInativadoEvent(new UsuarioInativadoEvent("sub-2"));

        verify(provider).evict("sub-1");
        verify(provider).evict("sub-2");
    }
}
