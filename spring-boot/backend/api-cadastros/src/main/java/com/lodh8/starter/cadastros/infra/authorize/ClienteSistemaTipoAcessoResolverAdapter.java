package com.lodh8.starter.cadastros.infra.authorize;

import com.lodh8.starter.authorize.app.TipoAcessoResolverService;
import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.VinculoAcesso;
import com.lodh8.starter.identity.clientapi.app.ClientApiService;
import com.lodh8.starter.shared.models.enums.TipoAcesso;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Service accounts ({@code ClientApi}): {@code sub} (usuário de service account) em {@code identity.tb_client_api}.
 * O tipo gravado no cadastro do client (normalmente {@link TipoAcesso#CLIENTE_SISTEMA}) é o resultado.
 */
@Service
@RequiredArgsConstructor
public class ClienteSistemaTipoAcessoResolverAdapter implements TipoAcessoResolverService {

    private final ClientApiService clientApiService;

    @Override
    public Optional<VinculoAcesso> resolver(OAuthUser oauthUser) {
        if (oauthUser == null || StringUtils.isBlank(oauthUser.userId())) {
            return Optional.empty();
        }
        return clientApiService.findAcessoByServiceAccountId(oauthUser.userId())
                .map(acesso -> new VinculoAcesso(acesso.tipo(), acesso.relacionadoId(), acesso.id()));
    }

}
