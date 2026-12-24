package com.lodh8.starter.authorize.app;

import com.lodh8.starter.authorize.domain.OAuthUser;
import com.lodh8.starter.authorize.domain.VinculoAcesso;

import java.util.Optional;

/**
 * Estratégia de resolução de tipo de acesso: uma implementação por tipo, cada uma procurando a identidade
 * ({@code sub}) na <b>sua própria tabela</b>. Implementações ficam no composition root (quebra de ciclo
 * Modulith: authorize não enxerga os BCs donos das tabelas).
 */
public interface TipoAcessoResolverService {

    Optional<VinculoAcesso> resolver(OAuthUser oauthUser);

}
