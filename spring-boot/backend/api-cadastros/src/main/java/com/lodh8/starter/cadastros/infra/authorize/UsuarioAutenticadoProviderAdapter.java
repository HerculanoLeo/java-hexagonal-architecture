package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.TipoAcessoResolverService;
import com.lodh8.starter.authorize.app.UsuarioAutenticadoProviderService;
import com.lodh8.starter.authorize.domain.GrupoAutenticado;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.UsuarioAutenticado;
import com.lodh8.starter.authorize.domain.VinculoAcesso;
import com.lodh8.starter.identity.grupos.app.GrupoService;
import com.lodh8.starter.plataforma.usuarios.app.UsuarioSistemaService;
import com.lodh8.starter.plataforma.usuarios.domain.UsuarioSistema;
import com.lodh8.starter.shared.models.enums.Status;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import com.lodh8.starter.shared.utils.IdentificadorLog;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UsuarioAutenticadoProviderAdapter implements UsuarioAutenticadoProviderService {

    protected static final String USER_CACHE_KEY = "authenticated-user-cache";

    private final UsuarioSistemaService usuarioSistemaService;

    private final GrupoService grupoService;

    private final CacheManager cacheManager;

    private final List<TipoAcessoResolverService> resolvers;

    @Override
    public UsuarioAutenticado usuarioAutenticado(OAuthUser user) {
        log.info(
                "usuarioAutenticadoProvider usuarioAutenticado inicio userId={}",
                IdentificadorLog.mascarar(user != null ? user.userId() : null)
        );
        log.debug("usuarioAutenticadoProvider usuarioAutenticado inicio userId={}", user != null ? user.userId() : null);
        var cache = cacheManager.getCache(USER_CACHE_KEY);

        var cacheKey = user != null ? getCacheKey(user) : null;

        if (null != cache && StringUtils.isNotBlank(cacheKey)) {
            var authenticatedUserCache = cache.get(cacheKey, UsuarioAutenticado.class);

            if (null != authenticatedUserCache) {
                log.info("usuarioAutenticadoProvider usuarioAutenticado fim origem=cache tipo={}", authenticatedUserCache.tipo());
                return authenticatedUserCache;
            }

            var authenticatedUser = getUsuarioAutenticado(user);

            // ANONYMOUS não é cacheado: o vínculo pode ser criado logo depois (cadastro em andamento).
            if (!TipoAcesso.ANONYMOUS.equals(authenticatedUser.tipo())) {
                cache.put(cacheKey, authenticatedUser);
            }

            log.info("usuarioAutenticadoProvider usuarioAutenticado fim origem=provedor tipo={}", authenticatedUser.tipo());
            return authenticatedUser;
        }

        var result = getUsuarioAutenticado(user);
        log.info("usuarioAutenticadoProvider usuarioAutenticado fim origem=provedor tipo={}", result.tipo());
        return result;
    }

    @Override
    public GrupoAutenticado grupo(OAuthUser user) {
        log.info(
                "usuarioAutenticadoProvider grupo inicio userId={}",
                IdentificadorLog.mascarar(user != null ? user.userId() : null)
        );
        log.debug("usuarioAutenticadoProvider grupo inicio userId={}", user != null ? user.userId() : null);
        var tipo = usuarioAutenticado(user).tipo();
        var grupo = switch (tipo) {
            case USUARIO_SISTEMA -> this.grupoService.findByIdentityId(user.userId())
                    .map(g -> new GrupoAutenticado(g.id(), g.nome(), g.roles()))
                    .orElseGet(() -> {
                        // Usuário principal sem grupo: flag main no banco local.
                        var isMain = this.usuarioSistemaService.findByIdentityId(user.userId())
                                .map(UsuarioSistema::main)
                                .orElse(false);
                        if (isMain) {
                            return new GrupoAutenticado(
                                    "main",
                                    "Usuário principal",
                                    user.roles()
                            );
                        }
                        return null;
                    });
            case null, default -> null;
        };
        log.info(
                "usuarioAutenticadoProvider grupo fim resultado={}",
                grupo != null ? "ok" : "ausente"
        );
        return grupo;
    }

    protected UsuarioAutenticado getUsuarioAutenticado(OAuthUser user) {
        if (user == null) {
            return new UsuarioAutenticado(TipoAcesso.ANONYMOUS);
        }

        if (user.interno()) {
            return new UsuarioAutenticado(null, user.clientId(), null, null, null, TipoAcesso.CLIENTE_SISTEMA, Status.ATIVO, 0);
        }

        if (StringUtils.isBlank(user.userId())) {
            return new UsuarioAutenticado(TipoAcesso.ANONYMOUS);
        }

        var vinculos = resolvers.stream()
                .map(resolver -> resolver.resolver(user))
                .flatMap(Optional::stream)
                .toList();

        if (vinculos.isEmpty()) {
            log.warn(
                    "usuarioAutenticadoProvider resolverTipoAcesso userId={} resultado=sem_vinculo tipo=ANONYMOUS",
                    IdentificadorLog.mascarar(user.userId())
            );
            return new UsuarioAutenticado(TipoAcesso.ANONYMOUS);
        }

        if (vinculos.size() > 1) {
            var tipos = vinculos.stream().map(VinculoAcesso::tipo).toList();
            log.error(
                    "usuarioAutenticadoProvider resolverTipoAcesso userId={} resultado=multiplos_vinculos tipos={}",
                    IdentificadorLog.mascarar(user.userId()),
                    tipos
            );
            throw new IllegalStateException("identidade vinculada a mais de um tipo de acesso: " + tipos);
        }

        var vinculo = vinculos.getFirst();
        log.debug(
                "usuarioAutenticadoProvider resolverTipoAcesso userId={} tipo={} relacionadoId={}",
                user.userId(),
                vinculo.tipo(),
                vinculo.relacionadoId()
        );
        return new UsuarioAutenticado(
                vinculo.localId(),
                user.userId(),
                vinculo.relacionadoId(),
                vinculo.nome(),
                vinculo.email(),
                vinculo.tipo(),
                vinculo.status(),
                vinculo.versao()
        );
    }

    @Override
    public void atualizarNome(UUID usuarioId, String nome, OAuthUser oauthUser) {
        log.info(
                "usuarioAutenticadoProvider atualizarNome inicio id={}",
                IdentificadorLog.mascarar(usuarioId)
        );
        log.debug("usuarioAutenticadoProvider atualizarNome inicio id={}", usuarioId);
        usuarioSistemaService.updateNome(usuarioId, nome);

        evict(getCacheKey(oauthUser));
        log.info(
                "usuarioAutenticadoProvider atualizarNome fim id={}",
                IdentificadorLog.mascarar(usuarioId)
        );
    }

    @Override
    public void evict(String identityId) {
        var cache = cacheManager.getCache(USER_CACHE_KEY);
        if (null != cache && StringUtils.isNotBlank(identityId)) {
            cache.evict(identityId);
            log.info("usuarioAutenticadoProvider evict identityId={}", IdentificadorLog.mascarar(identityId));
        }
    }

    protected String getCacheKey(OAuthUser oauthUser) {
        return Optional.ofNullable(oauthUser.userId()).orElseGet(oauthUser::clientId);
    }

}
