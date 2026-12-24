package com.lodh8.starter.seguranca.sessao.app;

public interface SessaoService {

    /**
     * Invalida todas as sessões Keycloak do usuário identificado pelo id no IdP.
     * Agnóstico a tipo de acesso / tenant.
     */
    void invalidateByIdentityId(String identityId);

    /**
     * Invalida uma sessão Keycloak específica pelo seu sessionId (claim sid).
     */
    void invalidateBySessionId(String sessionId);

}
