package com.lodh8.starter.identity.clientapi.infra.persistence;

import com.lodh8.starter.shared.models.enums.TipoAcesso;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.generator.EventType;

import java.io.Serial;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "tb_client_api", schema = "identity")
public class ClientApiEntity implements Serializable {

    @Serial
    private static final long serialVersionUID = 3061937415503297514L;

    @Id
    @Generated(event = EventType.INSERT)
    @Column(name = "id", nullable = false, updatable = false, insertable = false)
    private UUID id;

    @Column(name = "id_client", nullable = false, length = 36)
    private String idClient;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "id_service_account", nullable = false, length = 36)
    private String idServiceAccount;

    @Column(name = "tipo", nullable = false, length = 2)
    private TipoAcesso tipo;

    @Column(name = "id_relacionado", length = 36)
    private String idRelacionado;

    @CreationTimestamp
    @Column(name = "dt_criacao", nullable = false)
    private OffsetDateTime dataCriacao;

    @UpdateTimestamp
    @Column(name = "dt_atualizacao")
    private OffsetDateTime dataAtualizacao;
}
