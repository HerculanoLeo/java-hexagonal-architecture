# Jenkins — starter

Scripts de Pipeline do projeto **starter**, executados pelas shared libraries Jenkins (`github-trigger`, `build-shared-library`, `deploy-shared-library`).

```text
GitHub webhook
  → job trigger  (github-trigger.jenkinsfile)
  → job build    (build.jenkinsfile)
  → job deploy   (deploy.jenkinsfile)  → repositório Ansible de deploy
```

Os valores nos `.jenkinsfile` são **placeholders** (`EXAMPLE_ORG`, `artifacts.example.com`, …) — substitui pela tua org, registry e credenciais.

## Arquivos

| Arquivo | Job Jenkins sugerido | Library |
|---------|----------------------|---------|
| [`github-trigger.jenkinsfile`](github-trigger.jenkinsfile) | `org/starter/github-trigger` | `github-trigger` |
| [`build.jenkinsfile`](build.jenkinsfile) | `org/starter/build` | `build-shared-library` |
| [`deploy.jenkinsfile`](deploy.jenkinsfile) | `org/starter/deploy` | `deploy-shared-library` |

No Jenkins: pasta `org` → pasta `starter` → pipelines com o mesmo nome dos arquivos (sem `.jenkinsfile`).

Os scripts usam paths absolutos `org/starter/build` e `org/starter/deploy` no `build job:`.

## Pré-requisitos

### Shared libraries no Jenkins

Cadastre as Global Pipeline Libraries (Modern SCM) conforme o README do teu repo de shared libraries:

| Nome | Library Path |
|------|--------------|
| `github-trigger` | `github-trigger` |
| `build-shared-library` | `build` |
| `deploy-shared-library` | `deploy` |

Agents: label `worker` (build e deploy). O `github-trigger` continua em `agent any` (fixado na shared library).

### Version API

Registrar o alias `starter` por ambiente (`develop`, `staging`, `production`) antes da primeira build. A lib busca/atualiza semver em `{versionApiUri}/version/starter/{env}`.

### Repositório Ansible de deploy

O deploy faz checkout do URL definido em `deploy.jenkinsfile` (`ansibleRepositoryUrl`). É necessário existir:

- `ansible/ansible.cfg`
- `ansible/playbooks/deploy.yml`
- inventário em `ansible/inventories/{develop|staging|production}/`
- host limit `{project}-{environment}` → ex.: `starter-staging`

`DeployChoices` na shared library já inclui o slug `starter`.

### Credenciais Jenkins (IDs usados pelos scripts)

| ID | Uso |
|----|-----|
| `github-app` | Checkout da app, shared libraries e repo Ansible (GitHub App / PAT) |
| `devops` | Auth HTTP da Version API (`httpRequest`) + registry Docker no deploy |
| `artifacts-keeper` | Username/password do registry de artefatos — push no build e pull no deploy |
| `pipeline-maven-settings` | Config File Provider — `settings.xml` (deps privadas) |
| `develop-env-secrets` / `staging-env-secrets` / `production-env-secrets` | Secret file com bootstrap OpenBao AppRole (`openbao_approle_creds`); config/secrets de runtime vêm do KV |
| `ssh-develop` / `ssh-staging` / `ssh-production` | SSH por ambiente |

Substitua `REPLACE_ME` nos webhooks Discord de build e deploy.

Na shared library, `secretVarsCredentialId` é opcional: se omitido, o Ansible roda sem `-e @$SECRET_VARS_FILE`. Com ID apontando para um Secret file vazio, o job valida a credencial sem injetar vars reais.

## Generic Webhook Trigger (job `github-trigger`)

**Não basta** apontar o webhook do GitHub para a URL do job. O job usa o plugin **Generic Webhook Trigger**.

| Param | JSONPath |
|-------|----------|
| `GIT_BRANCH_PUSH` | `$.ref` |
| `GIT_BRANCH_MERGE` | `$.pull_request.base.ref` |

Token do job (exemplo): `starter-github`

URL do webhook no GitHub:

```text
https://jenkins.example.com/generic-webhook-trigger/invoke?token=starter-github
```

Eventos sugeridos: **Push** e **Pull request**. Content type: `application/json`.

Mapeamento de ambiente (shared library):

- branch `develop` → `develop` (trigger default **off**)
- branch `staging` → `staging` (on)
- tag semver `X.Y.Z` → `production` (on)

O checkbox “GitHub hook trigger for GITScm polling” **não** é o mecanismo deste fluxo.

## O que a build produz

| Etapa | Detalhe |
|-------|---------|
| Maven | `./spring-boot/backend/pom.xml` → `clean package -DskipTests` (JAR `api-cadastros/target/app.jar`) |
| Docker | Push para o registry configurado (ex.: `artifacts.example.com/org/starter-api-cadastros`) |

Tags de imagem vêm da Version API (`X.Y.Z-develop` / `X.Y.Z-staging` / `X.Y.Z` em production).

Compose local continua com nomes curtos (`starter-api-cadastros:${VERSION}`). Em deploy, o Ansible puxa a imagem do teu registry.

## Deploy

Último elo do fluxo. Com `autoDeployEnvs` (default da lib: `staging`), a build dispara o job `deploy` automaticamente após push bem-sucedido nesse ambiente. Deploy manual: rode `starter/deploy` com `DEPLOY_ENV` e `IMAGE_VERSIONS`.
