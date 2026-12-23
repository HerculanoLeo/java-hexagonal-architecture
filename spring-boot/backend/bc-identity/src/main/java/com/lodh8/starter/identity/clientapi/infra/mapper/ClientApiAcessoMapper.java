package com.lodh8.starter.identity.clientapi.infra.mapper;

import com.lodh8.starter.identity.clientapi.domain.ClientApiAcesso;
import com.lodh8.starter.identity.clientapi.infra.persistence.ClientApiEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingConstants;

@Mapper(componentModel = MappingConstants.ComponentModel.SPRING)
public interface ClientApiAcessoMapper {

    @Mapping(target = "serviceAccountId", source = "idServiceAccount")
    @Mapping(target = "relacionadoId", source = "idRelacionado")
    ClientApiAcesso domain(ClientApiEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "idServiceAccount", source = "serviceAccountId")
    @Mapping(target = "idRelacionado", source = "relacionadoId")
    @Mapping(target = "dataCriacao", ignore = true)
    @Mapping(target = "dataAtualizacao", ignore = true)
    ClientApiEntity entity(ClientApiAcesso domain);

}
