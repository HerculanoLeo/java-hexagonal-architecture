package com.lodh8.starter.identity.clientapi.domain.events;

/**
 * Vínculo de acesso do client mudou (relacionadoId, inativação ou remoção): invalida caches do usuário autenticado.
 */
public record ClientApiAcessoAlteradoEvent(String id, String serviceAccountId) {
}
