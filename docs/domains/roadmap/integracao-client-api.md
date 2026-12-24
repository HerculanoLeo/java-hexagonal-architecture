# Integração Client API (secret rotativo)

## Classificação (planejada)

- **DDD:** Core (IAM) — extensão de `identity` / `clientapi`
- **Camada:** backend (`bc-identity`) + Keycloak (realm)

## Objetivo

Permitir que cada organização integradora (cliente do sistema) tenha um **client de integração** próprio no Keycloak,
com **client secret rotativo** e **zero downtime** na troca de credencial. O secret novo é exibido uma única vez na
resposta da criação/rotação; o secret anterior permanece válido durante uma janela de graça configurável.

## Evidências atuais

- `ClientApiProviderAdapter` (`bc-identity`) já cria clients com service account, atribui role via
  `realmLevel()` e expõe `regenerateSecret(id)`, que chama `generateNewSecret()` e retorna `void`.
- Tipo de acesso (`CLIENTE_SISTEMA`) e `relacionadoId` ficam hoje em atributos do usuário de service account no Keycloak.
- `starter-realm.json` não possui Client Policy de rotação de secret.
- `keycloak-admin-client` em `26.0.13` (`spring-boot/backend/pom.xml`).

## Dependências

- **Migração para client roles** (client `starter`): o client de integração recebe as roles do client `starter`,
  não realm roles.
- **Resolução de `TipoAcesso` pelo backend**: o vínculo `CLIENTE_SISTEMA` + `relacionadoId` passa a ser persistido
  em tabela local, não mais em atributo do Keycloak.

## Implementação sugerida

1. **Client Policy no realm** (`starter-realm.json`):
   - Client Profile com o executor `client-secret-rotation`, configurando `expiration-period` (ex.: 90 dias) e
     `rotated-expiration-period` (janela de graça, ex.: 7 dias).
   - Client Policy vinculando o profile **somente** aos clients de integração, por condition (ex.: client scope ou
     atributo marcador). Não afetar `webapp` nem `starter-api-cadastros`.
   - Validar nome do executor e parâmetros contra a versão do Keycloak usada no `docker-compose`.
2. **Criação e rotação** (`ClientApiProviderAdapter` / `ClientApiService`):
   - `regenerateSecret` passa a retornar o novo secret apenas na resposta HTTP.
   - Nunca persistir o secret no banco local nem logar (regra de logging do backend).
3. **Metadados de expiração**: ler dos `attributes` do `ClientRepresentation`
   `client.secret.creation.time` e `client.secret.rotated.expiration.time` para exibir validade e existência de
   secret anterior em janela de graça.
4. **Encerramento antecipado da janela de graça**: endpoint para remover `client.secret.rotated` e
   `client.secret.rotated.expiration.time` (vazamento ou confirmação da troca pelo integrador).
5. **Registro do client**: marcar o client de integração no `register()` para cair na Client Policy.
6. **Endpoints, Postman e docs**: novos endpoints em `/sistema/*` na collection Postman
   (`postman-collection.mdc`), e atualização de `docs/domains/core/iam/` após a entrega.

## Fora do escopo (por ora)

- Multi-tenant e seleção de organização ativa (ver [multi-tenant.md](multi-tenant.md)).
- Autenticação de integrador com mTLS ou assinatura de requisição.

## Referências

- [multi-tenant.md](multi-tenant.md) — modelo de organização
- [core/iam/identity-keycloak.md](../core/iam/identity-keycloak.md) — integração Keycloak
- [generic/api-cadastros.md](../generic/api-cadastros.md) — composição da API
