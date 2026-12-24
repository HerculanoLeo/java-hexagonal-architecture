package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.UsuarioAutenticadoProviderService;
import com.lodh8.starter.identity.clientapi.domain.events.ClientApiAcessoAlteradoEvent;
import com.lodh8.starter.identity.usuario.domain.events.UsuarioAtivadoEvent;
import com.lodh8.starter.identity.usuario.domain.events.UsuarioInativadoEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Invalida o cache do usuário autenticado quando o vínculo/status da identidade muda.
 */
@Component
@RequiredArgsConstructor
public class UsuarioAutenticadoCacheListeners {

    private final UsuarioAutenticadoProviderService usuarioAutenticadoProviderService;

    @ApplicationModuleListener
    public void onClientApiAcessoAlteradoEvent(ClientApiAcessoAlteradoEvent event) {
        usuarioAutenticadoProviderService.evict(event.serviceAccountId());
    }

    @ApplicationModuleListener
    public void onUsuarioAtivadoEvent(UsuarioAtivadoEvent event) {
        usuarioAutenticadoProviderService.evict(event.id());
    }

    @ApplicationModuleListener
    public void onUsuarioInativadoEvent(UsuarioInativadoEvent event) {
        usuarioAutenticadoProviderService.evict(event.id());
    }

}
