package com.lodh8.starter.shared.models.enums;

import com.herculanoleo.spring.me.models.annotation.MappedEnum;
import com.herculanoleo.spring.me.models.enums.MapperEnum;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
@MappedEnum
public enum TipoAcesso implements MapperEnum {
    USUARIO_SISTEMA("ST", "admin"),
    CLIENTE_SISTEMA("CL", "admin"),
    ANONYMOUS("AN", null),
    ;

    private final String value;

    private final String adminRole;

    /**
     * Chaves de atributo de <b>grupo</b> e de <b>role</b> no Keycloak (metadado). Não são lidas do token nem
     * gravadas em usuários: o tipo de acesso do usuário é decidido pelo backend.
     */
    public static final String APPLICATION_TYPE_KEY = "application.type";

    public static final String APPLICATION_RELACIONADO_ID_KEY = "application.relacionadoId";

}
