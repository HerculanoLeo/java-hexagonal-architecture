package com.lodh8.starter.authorize.domain;


import java.util.Collection;

/**
 * Identidade vinda do token: só {@code sub}, client e permissões (client roles do resource client).
 * Tipo de acesso e tenant são resolvidos pelo backend ({@link VinculoAcesso}).
 *
 * @param interno {@code true} para a identidade da própria API fora de request (jobs), sem token.
 */
public record OAuthUser(
        String userId,
        String tokenType,
        String accessToken,
        String realm,
        String clientId,
        Collection<String> roles,
        boolean interno
) {

    public static OAuthUser anonimo() {
        return new OAuthUser(null, null, null, null, null, null, false);
    }

    public static OAuthUser sistemaInterno(String clientId, String realm) {
        return new OAuthUser(null, null, null, realm, clientId, null, true);
    }

}
