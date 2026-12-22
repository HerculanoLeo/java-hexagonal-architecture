# Formulários — padrão Zod + SentinelFlow

Duas camadas de validação com o **mesmo vocabulário de campos**:

1. **Cliente (Zod):** schema na entity (`entities/<x>/model/<x>.ts`), passado como Standard Schema em `validators.onDynamic`. Com `revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' })` (default do `useAppForm`), valida no primeiro submit e revalida a cada mudança depois dele.
2. **Servidor (SentinelFlow):** validators `app/*Validator` no backend lançam `ValidatorException`, convertida pelo `CommonExceptionHandler` em `400`:

```json
{
  "message": "there are invalid fields",
  "timestamp": "2026-12-22T13:00:00-03:00",
  "errors": [{ "fieldName": "nome", "messages": ["nome deve ter ao menos 2 caracteres"] }],
  "uid": "8b1f..."
}
```

Demais erros: `{ message, timestamp, uid }` (`ServerExceptionResponse`). Bean Validation (`@Valid`) responde ProblemDetail (`detail`) — tratado como 400 sem campo.

O formato legado `fieldErrors[{ field, message }]` **não** é emitido por nenhum endpoint e foi removido.

## Regras

- Nomes de campo do form = nomes do validator SentinelFlow (mapeamento 1:1). `fieldMap` só quando divergir.
- Regras e mensagens do Zod espelham as do SentinelFlow (tabelas em cada spec de página).
- Proibido `as any` em validators.

## API (`shared/ui/form`)

```ts
const save = useServerFn(createGrupo)
const form = useAppForm({
  defaultValues,
  validators: { onDynamic: grupoFormSchema },
  onSubmit: async ({ value }) => { await save({ data: value }) },
})
```

- `useAppForm` (via `createFormHook`) embute `try/catch` e chama `mapServerErrors(error, formApi)`. Para `fieldMap`, capture o erro no `onSubmit` e chame `mapServerErrors` diretamente.
- A server fn usa `.validator(sentinelValidator(grupoFormSchema))`: payload inválido responde 400 no mesmo formato SentinelFlow, então o mapeamento para os campos é idêntico ao erro do backend.
- Campos registrados: `TextField`, `PasswordField`, `SelectField`, `CheckboxField`, `CheckboxGroupField`, `DateField`, `ColorField`. Componentes de form: `SubmitButton`, `FormActions`.

## `mapServerErrors`

| Erro | Efeito |
|------|--------|
| `ApiHttpError` com `errors[]` | `setFieldMeta(field, errorMap.onServer)` + toast "Há dados incorretos no formulário." |
| `errors[]` com campo inexistente no form | mensagem vai para o toast |
| `400` sem `errors` | toast atenção com `message`/`detail` |
| demais | toast falha "Não foi possível concluir a operação" + `message` + `uid` (código para suporte) |

O erro do servidor é limpo quando o usuário altera o campo.

## Fronteira server fn

`ApiHttpError { status, payload }` é registrado como serialization adapter do Start, então chega ao cliente como instância real.
