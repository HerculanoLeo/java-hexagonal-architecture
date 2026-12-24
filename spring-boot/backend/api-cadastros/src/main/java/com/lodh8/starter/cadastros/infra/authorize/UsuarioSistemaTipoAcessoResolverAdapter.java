package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.TipoAcessoResolverService;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.VinculoAcesso;
import com.lodh8.starter.plataforma.usuarios.app.UsuarioSistemaService;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * {@link TipoAcesso#USUARIO_SISTEMA}: {@code sub} em {@code plataforma.tb_sistema_usuario}.
 */
@Service
@RequiredArgsConstructor
public class UsuarioSistemaTipoAcessoResolverAdapter implements TipoAcessoResolverService {

    private final UsuarioSistemaService usuarioSistemaService;

    @Override
    public Optional<VinculoAcesso> resolver(OAuthUser oauthUser) {
        if (oauthUser == null || StringUtils.isBlank(oauthUser.userId())) {
            return Optional.empty();
        }
        return usuarioSistemaService.findByIdentityId(oauthUser.userId())
                .map(usuario -> new VinculoAcesso(
                        TipoAcesso.USUARIO_SISTEMA,
                        null,
                        usuario.id(),
                        usuario.nome(),
                        usuario.email(),
                        usuario.status(),
                        usuario.versao()
                ));
    }

}
