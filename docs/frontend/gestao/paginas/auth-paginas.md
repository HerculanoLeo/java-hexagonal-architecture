# Login e Register

## `/login`

- **Guard:** se houver sessão → redirect `/`.
- **Search:** `redirect?: string` (zod; apenas paths relativos iniciados por `/` são aceitos).
- **Layout:** `auth-layout` (painel com gradiente de branding + card).
- **UI:** título "Acesse o painel", descrição "Entre com seu usuário corporativo para continuar.", botão "Entrar" (ícone `KeyRound`) → navegação de documento para `/api/auth/login?redirect=...`. Spinner enquanto navega.
- **Erro de callback:** `?error=` exibe alerta "Não foi possível concluir o login. Tente novamente."

## `/register`

- **Guard:** se houver sessão → redirect `/` (*correção*).
- **UI:** placeholder "Cadastro" / "O cadastro de novos usuários será disponibilizado em breve." + link para `/login`.

## Aceite

- Sem sessão, `/administracao/...` redireciona para `/login?redirect=/administracao/...` e, após login, volta para a rota original.
- `redirect=https://externo` é ignorado.
