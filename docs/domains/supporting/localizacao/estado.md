# Estado

## Classificação

- **DDD:** Supporting
- **Camada:** backend

## Responsabilidade

CRUD/listagem de estados (UF) brasileiros para referência em formulários.

## Onde encontrar

| Artefato   | Path                                                                                         |
|------------|----------------------------------------------------------------------------------------------|
| Controller | `bc-localizacao/.../estado/api/controller/EstadoController.java`                            |
| Service    | `bc-localizacao/.../estado/app/impl/EstadoServiceImpl.java`                                 |
| Entity     | `bc-localizacao/.../estado/infra/persistence/EstadoEntity.java`                             |
| Liquibase  | `bc-localizacao/src/main/resources/db/changelog/localizacao/` (schema `localizacao`, `tb_estado`) |
| Tests      | `bc-localizacao/src/test/.../EstadoControllerTest.java`                                     |

## Contratos

### REST

| Método   | Path                              | Descrição          |
|----------|-----------------------------------|--------------------|
| GET      | `/api/v1/localizacao/estado`      | Listar             |
| GET      | `/api/v1/localizacao/estado/{id}` | Por ID             |
| POST/PUT | `/api/v1/localizacao/estado`      | Manutenção (admin) |

## Dependências

- Enum `EstadoSigla` em `shared-kernel`

## Implementação futura

- Combobox em formulários frontend
