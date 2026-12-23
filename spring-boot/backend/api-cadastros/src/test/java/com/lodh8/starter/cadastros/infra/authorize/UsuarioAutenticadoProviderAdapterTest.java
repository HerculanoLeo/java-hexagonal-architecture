package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.TipoAcessoResolverService;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.UsuarioAutenticado;
import com.lodh8.starter.authorize.domain.VinculoAcesso;
import com.lodh8.starter.identity.grupos.app.GrupoService;
import com.lodh8.starter.plataforma.usuarios.app.UsuarioSistemaService;
import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UsuarioAutenticadoProviderAdapterTest {

    private static final String SUB = "user-identity-id";

    private UsuarioSistemaService usuarioSistemaService;
    private CacheManager cacheManager;
    private Cache cache;
    private TipoAcessoResolverService usuarioResolver;
    private TipoAcessoResolverService clienteResolver;
    private UsuarioAutenticadoProviderAdapter adapter;

    @BeforeEach
    void setUp() {
        usuarioSistemaService = mock(UsuarioSistemaService.class);
        cacheManager = mock(CacheManager.class);
        cache = mock(Cache.class);
        usuarioResolver = mock(TipoAcessoResolverService.class);
        clienteResolver = mock(TipoAcessoResolverService.class);
        when(usuarioResolver.resolver(any())).thenReturn(Optional.empty());
        when(clienteResolver.resolver(any())).thenReturn(Optional.empty());
        adapter = new UsuarioAutenticadoProviderAdapter(
                usuarioSistemaService,
                mock(GrupoService.class),
                cacheManager,
                List.of(usuarioResolver, clienteResolver)
        );
    }

    private static OAuthUser user(String sub) {
        return new OAuthUser(sub, "Bearer", "token", "starter", "webapp", List.of("usuarios"), false);
    }

    private static VinculoAcesso vinculoUsuario(UUID id) {
        return new VinculoAcesso(TipoAcesso.USUARIO_SISTEMA, null, id, "Test User", "test@example.com", Status.ATIVO, 1);
    }

    @Test
    void getUsuarioAutenticado_umVinculo_montaUsuarioComDadosDoResolver() {
        var id = UUID.randomUUID();
        var oauthUser = user(SUB);
        when(usuarioResolver.resolver(oauthUser)).thenReturn(Optional.of(vinculoUsuario(id)));

        var result = adapter.getUsuarioAutenticado(oauthUser);

        assertEquals(id, result.id());
        assertEquals(SUB, result.identityId());
        assertEquals("Test User", result.nome());
        assertEquals("test@example.com", result.email());
        assertEquals(TipoAcesso.USUARIO_SISTEMA, result.tipo());
        assertEquals(Status.ATIVO, result.status());
        assertEquals(1, result.versao());
    }

    @Test
    void getUsuarioAutenticado_vinculoCliente_carregaTenantDoBackend() {
        var id = UUID.randomUUID();
        var oauthUser = user("sa-user-id");
        when(clienteResolver.resolver(oauthUser))
                .thenReturn(Optional.of(new VinculoAcesso(TipoAcesso.CLIENTE_SISTEMA, "tenant-1", id)));

        var result = adapter.getUsuarioAutenticado(oauthUser);

        assertEquals(TipoAcesso.CLIENTE_SISTEMA, result.tipo());
        assertEquals("tenant-1", result.relacionadoId());
        assertEquals("sa-user-id", result.identityId());
        assertEquals(id, result.id());
    }

    @Test
    void getUsuarioAutenticado_semRegistroEmNenhumaTabela_retornaAnonymous() {
        var result = adapter.getUsuarioAutenticado(user(SUB));

        assertEquals(TipoAcesso.ANONYMOUS, result.tipo());
        assertNull(result.relacionadoId());
    }

    @Test
    void getUsuarioAutenticado_maisDeUmVinculo_lancaErroExplicito() {
        var oauthUser = user(SUB);
        when(usuarioResolver.resolver(oauthUser)).thenReturn(Optional.of(vinculoUsuario(UUID.randomUUID())));
        when(clienteResolver.resolver(oauthUser))
                .thenReturn(Optional.of(new VinculoAcesso(TipoAcesso.CLIENTE_SISTEMA, null, UUID.randomUUID())));

        var ex = assertThrows(IllegalStateException.class, () -> adapter.getUsuarioAutenticado(oauthUser));
        assertTrue(ex.getMessage().contains("USUARIO_SISTEMA"));
        assertTrue(ex.getMessage().contains("CLIENTE_SISTEMA"));
    }

    @Test
    void getUsuarioAutenticado_userNulo_retornaAnonymous() {
        assertEquals(TipoAcesso.ANONYMOUS, adapter.getUsuarioAutenticado(null).tipo());
    }

    @Test
    void getUsuarioAutenticado_subVazio_retornaAnonymousSemConsultarResolvers() {
        var result = adapter.getUsuarioAutenticado(user(" "));

        assertEquals(TipoAcesso.ANONYMOUS, result.tipo());
        verify(usuarioResolver, never()).resolver(any());
        verify(clienteResolver, never()).resolver(any());
    }

    @Test
    void getUsuarioAutenticado_sistemaInterno_retornaClienteSistemaSemConsultarResolvers() {
        var result = adapter.getUsuarioAutenticado(OAuthUser.sistemaInterno("starter-api-cadastros", "starter"));

        assertEquals(TipoAcesso.CLIENTE_SISTEMA, result.tipo());
        assertEquals("starter-api-cadastros", result.identityId());
        verify(usuarioResolver, never()).resolver(any());
    }

    @Test
    void usuarioAutenticado_emCache_naoConsultaResolvers() {
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);
        var cached = new UsuarioAutenticado(TipoAcesso.USUARIO_SISTEMA);
        when(cache.get(SUB, UsuarioAutenticado.class)).thenReturn(cached);

        assertSame(cached, adapter.usuarioAutenticado(user(SUB)));
        verify(usuarioResolver, never()).resolver(any());
    }

    @Test
    void usuarioAutenticado_foraDoCache_resolveECacheia() {
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);
        var oauthUser = user(SUB);
        when(usuarioResolver.resolver(oauthUser)).thenReturn(Optional.of(vinculoUsuario(UUID.randomUUID())));

        var result = adapter.usuarioAutenticado(oauthUser);

        verify(cache).put(SUB, result);
    }

    @Test
    void usuarioAutenticado_anonymous_naoECacheado() {
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);

        var result = adapter.usuarioAutenticado(user(SUB));

        assertEquals(TipoAcesso.ANONYMOUS, result.tipo());
        verify(cache, never()).put(any(), any());
    }

    @Test
    void usuarioAutenticado_semCache_resolveDireto() {
        when(cacheManager.getCache(anyString())).thenReturn(null);
        var oauthUser = user(SUB);
        when(usuarioResolver.resolver(oauthUser)).thenReturn(Optional.of(vinculoUsuario(UUID.randomUUID())));

        assertEquals(TipoAcesso.USUARIO_SISTEMA, adapter.usuarioAutenticado(oauthUser).tipo());
    }

    @Test
    void getCacheKey_withUserId_shouldReturnUserId() {
        assertEquals(SUB, adapter.getCacheKey(user(SUB)));
    }

    @Test
    void getCacheKey_withoutUserId_shouldReturnClientId() {
        assertEquals("client-id", adapter.getCacheKey(OAuthUser.sistemaInterno("client-id", "starter")));
    }

    @Test
    void evict_removeDoCache() {
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);

        adapter.evict(SUB);

        verify(cache).evict(SUB);
    }

    @Test
    void evict_chaveVazia_naoFazNada() {
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);

        adapter.evict(" ");

        verify(cache, never()).evict(any());
    }

    @Test
    void atualizarNome_shouldUpdateRepositoryAndEvictCache() {
        UUID usuarioId = UUID.randomUUID();
        when(cacheManager.getCache(UsuarioAutenticadoProviderAdapter.USER_CACHE_KEY)).thenReturn(cache);

        adapter.atualizarNome(usuarioId, "New Name", user("user-id"));

        verify(usuarioSistemaService).updateNome(usuarioId, "New Name");
        verify(cache).evict("user-id");
    }
}
