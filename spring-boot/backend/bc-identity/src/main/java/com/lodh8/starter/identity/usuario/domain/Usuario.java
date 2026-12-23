package com.lodh8.starter.identity.usuario.domain;

public record Usuario(
        String id,
        String nome,
        String email,
        boolean enabled,
        boolean emailVerified
) {
}
