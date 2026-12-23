package com.lodh8.starter.identity.clientapi.infra.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ClientApiEntityRepository extends JpaRepository<ClientApiEntity, UUID> {

    Optional<ClientApiEntity> findByIdClient(String idClient);

    Optional<ClientApiEntity> findByIdServiceAccount(String idServiceAccount);

    void deleteByIdClient(String idClient);

}
