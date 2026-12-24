CREATE TABLE IF NOT EXISTS identity.tb_client_api
(
    id                 UUID                     PRIMARY KEY NOT NULL DEFAULT uuidv7(),
    id_client          VARCHAR(36)                          NOT NULL,
    client_id          VARCHAR(255)                         NOT NULL,
    id_service_account VARCHAR(36)                          NOT NULL,
    tipo               CHAR(2)                              NOT NULL,
    id_relacionado     VARCHAR(36)                          NULL,
    dt_criacao         TIMESTAMP WITH TIME ZONE             NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dt_atualizacao     TIMESTAMP WITH TIME ZONE             NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_client_api_id_client UNIQUE (id_client),
    CONSTRAINT uk_client_api_client_id UNIQUE (client_id),
    CONSTRAINT uk_client_api_service_account UNIQUE (id_service_account)
);

CREATE INDEX IF NOT EXISTS ix_client_api_tipo_relacionado
    ON identity.tb_client_api (tipo, id_relacionado);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity TO ${app_role};
