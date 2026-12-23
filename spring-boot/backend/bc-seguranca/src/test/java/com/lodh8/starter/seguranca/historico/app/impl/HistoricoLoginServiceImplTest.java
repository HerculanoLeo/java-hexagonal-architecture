package com.lodh8.starter.seguranca.historico.app.impl;

import com.lodh8.starter.authorize.app.UsuarioAutenticadoService;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.UsuarioAutenticado;
import com.lodh8.starter.seguranca.historico.app.port.HistoricoLoginRepositoryPort;
import com.lodh8.starter.seguranca.historico.domain.HistoricoLoginRegister;
import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HistoricoLoginServiceImplTest {

    private HistoricoLoginRepositoryPort repository;

    private UsuarioAutenticadoService usuarioAutenticadoService;

    private HistoricoLoginServiceImpl service;

    private final OAuthUser oauthUser =
            new OAuthUser("sub-1", "Bearer", "token", "starter", "webapp", List.of("usuarios"), false);

    @BeforeEach
    void setUp() {
        repository = mock(HistoricoLoginRepositoryPort.class);
        usuarioAutenticadoService = mock(UsuarioAutenticadoService.class);
        service = new HistoricoLoginServiceImpl(repository, usuarioAutenticadoService);
    }

    private HistoricoLoginRegister registrado() {
        var captor = ArgumentCaptor.forClass(HistoricoLoginRegister.class);
        verify(repository).register(captor.capture());
        return captor.getValue();
    }

    @Test
    void register_usuarioSistema_gravaTipoEUsuarioResolvidosNoBackend() {
        var id = UUID.randomUUID();
        when(usuarioAutenticadoService.oauthUser()).thenReturn(oauthUser);
        when(usuarioAutenticadoService.usuarioAutenticado()).thenReturn(new UsuarioAutenticado(
                id, "sub-1", null, "Fulano", "a@b.com", TipoAcesso.USUARIO_SISTEMA, Status.ATIVO, 1
        ));

        service.register(" 10.0.0.1 ", "agent", "sessao-1", "a@b.com", "Fulano");

        var register = registrado();
        assertEquals("sub-1", register.identityId());
        assertEquals(id, register.usuarioId());
        assertEquals(TipoAcesso.USUARIO_SISTEMA, register.tipo());
        assertNull(register.relacionadoId());
        assertEquals("10.0.0.1", register.ip());
        assertEquals("sessao-1", register.sessaoBffId());
    }

    @Test
    void register_clienteSistema_gravaTenantSemUsuarioId() {
        when(usuarioAutenticadoService.oauthUser()).thenReturn(oauthUser);
        when(usuarioAutenticadoService.usuarioAutenticado()).thenReturn(new UsuarioAutenticado(
                UUID.randomUUID(), "sub-1", "tenant-1", null, null, TipoAcesso.CLIENTE_SISTEMA, Status.ATIVO, 0
        ));

        service.register(null, null, null, null, null);

        var register = registrado();
        assertEquals(TipoAcesso.CLIENTE_SISTEMA, register.tipo());
        assertEquals("tenant-1", register.relacionadoId());
        assertNull(register.usuarioId());
    }

    @Test
    void register_semVinculo_gravaAnonymous() {
        when(usuarioAutenticadoService.oauthUser()).thenReturn(oauthUser);
        when(usuarioAutenticadoService.usuarioAutenticado()).thenReturn(new UsuarioAutenticado(TipoAcesso.ANONYMOUS));

        service.register(null, null, null, null, null);

        var register = registrado();
        assertEquals(TipoAcesso.ANONYMOUS, register.tipo());
        assertNull(register.usuarioId());
    }

    @Test
    void register_sessaoJaRegistrada_naoDuplica() {
        when(repository.existsBySessaoBffId("sessao-1")).thenReturn(true);

        service.register(null, null, "sessao-1", null, null);

        verify(repository, never()).register(any());
        verifyNoInteractions(usuarioAutenticadoService);
    }

    @Test
    void register_semOAuthUser_naoGrava() {
        when(usuarioAutenticadoService.oauthUser()).thenReturn(OAuthUser.anonimo());

        service.register(null, null, null, null, null);

        verify(repository, never()).register(any());
    }
}
