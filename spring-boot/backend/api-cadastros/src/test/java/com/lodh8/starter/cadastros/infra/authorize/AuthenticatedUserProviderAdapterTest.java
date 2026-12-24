package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.domain.GrupoAutenticado;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.UsuarioAutenticado;
import com.lodh8.starter.identity.grupos.app.GrupoService;
import com.lodh8.starter.identity.grupos.domain.Grupo;
import com.lodh8.starter.plataforma.usuarios.app.UsuarioSistemaService;
import com.lodh8.starter.plataforma.usuarios.domain.UsuarioSistema;
import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cache.CacheManager;

import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * {@link UsuarioAutenticadoProviderAdapter#grupo}: grupo/roles do usuário conforme o tipo resolvido no backend.
 */
class AuthenticatedUserProviderAdapterTest {

    private UsuarioSistemaService usuarioSistemaService;

    private GrupoService grupoService;

    private UsuarioAutenticadoProviderAdapter adapter;

    private final OAuthUser oAuthUser =
            new OAuthUser("user-id", "Bearer", "token", "starter", "webapp", List.of("admin"), false);

    @BeforeEach
    void setUp() {
        usuarioSistemaService = mock(UsuarioSistemaService.class);
        grupoService = mock(GrupoService.class);
        adapter = spy(new UsuarioAutenticadoProviderAdapter(
                usuarioSistemaService,
                grupoService,
                mock(CacheManager.class),
                List.of()
        ));
    }

    private void tipoResolvido(TipoAcesso tipo) {
        doReturn(new UsuarioAutenticado(tipo)).when(adapter).usuarioAutenticado(oAuthUser);
    }

    @Test
    void grupo_usuarioSistema_comGrupo_retornaGrupoComClientRoles() {
        tipoResolvido(TipoAcesso.USUARIO_SISTEMA);
        var grupo = mock(Grupo.class);
        when(grupo.id()).thenReturn("group-id");
        when(grupo.nome()).thenReturn("Test Group");
        when(grupo.roles()).thenReturn(Collections.singleton("usuarios"));
        when(grupoService.findByIdentityId("user-id")).thenReturn(Optional.of(grupo));

        GrupoAutenticado result = adapter.grupo(oAuthUser);

        assertNotNull(result);
        assertEquals("group-id", result.id());
        assertEquals("Test Group", result.nome());
        assertTrue(result.roles().contains("usuarios"));
    }

    @Test
    void grupo_usuarioSistema_semGrupo_naoMain_retornaNull() {
        tipoResolvido(TipoAcesso.USUARIO_SISTEMA);
        when(grupoService.findByIdentityId("user-id")).thenReturn(Optional.empty());
        when(usuarioSistemaService.findByIdentityId("user-id")).thenReturn(Optional.empty());

        assertNull(adapter.grupo(oAuthUser));
    }

    @Test
    void grupo_usuarioSistema_semGrupo_main_retornaGrupoSinteticoComRolesDoToken() {
        tipoResolvido(TipoAcesso.USUARIO_SISTEMA);
        when(grupoService.findByIdentityId("user-id")).thenReturn(Optional.empty());
        when(usuarioSistemaService.findByIdentityId("user-id")).thenReturn(Optional.of(
                new UsuarioSistema(UUID.randomUUID(), "user-id", true, "main@example.com", "Main User", Status.ATIVO, 1, null, null)
        ));

        GrupoAutenticado result = adapter.grupo(oAuthUser);

        assertNotNull(result);
        assertEquals("main", result.id());
        assertEquals("Usuário principal", result.nome());
        assertTrue(result.roles().contains("admin"));
    }

    @Test
    void grupo_outrosTipos_retornaNull() {
        tipoResolvido(TipoAcesso.CLIENTE_SISTEMA);

        assertNull(adapter.grupo(oAuthUser));
        verify(grupoService, never()).findByIdentityId(any());
    }

    @Test
    void grupo_anonymous_retornaNull() {
        tipoResolvido(TipoAcesso.ANONYMOUS);

        assertNull(adapter.grupo(oAuthUser));
        verify(grupoService, never()).findByIdentityId(any());
    }
}
