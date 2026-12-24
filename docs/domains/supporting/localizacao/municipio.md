# Município

## Classificação

- **DDD:** Supporting
- **Camada:** backend

## Responsabilidade

CRUD/listagem de municípios vinculados a estados.

## Onde encontrar

| Artefato   | Path                                                                                            |
|------------|-------------------------------------------------------------------------------------------------|
| Controller | `bc-localizacao/.../municipio/api/controller/MunicipioController.java`                         |
| Service    | `bc-localizacao/.../municipio/app/impl/MunicipioServiceImpl.java`                              |
| Entity     | `bc-localizacao/.../municipio/infra/persistence/MunicipioEntity.java`                          |
| Liquibase  | `bc-localizacao/src/main/resources/db/changelog/localizacao/` (schema `localizacao`, `tb_municipio`) |
| Tests      | `bc-localizacao/src/test/.../MunicipioControllerTest.java`                                     |

## Contratos

### REST

| Método   | Path                                 | Descrição                  |
|----------|--------------------------------------|----------------------------|
| GET      | `/api/v1/localizacao/municipio`      | Listar (filtro por estado) |
| GET      | `/api/v1/localizacao/municipio/{id}` | Por ID                     |
| POST/PUT | `/api/v1/localizacao/municipio`      | Manutenção                 |

## Dependências

- Subdomínio estado (FK estado)

## Implementação futura

- Busca autocomplete no frontend
- Carga IBGE automatizada
