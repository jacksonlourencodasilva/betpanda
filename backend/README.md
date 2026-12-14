# bp-backend

API do novo backend. Stack: Better Auth + Supabase Postgres (via `pg`) + Hono.

## Setup

1. Copie `.env.example` para `.env` e preencha:
   - `SUPABASE_URL`: connection string do pooler (modo sessão, porta 5432, IPv4)
   - `BETTER_AUTH_SECRET`: segredo de 32+ caracteres
   - `BETTER_AUTH_URL`: URL base da API (ex.: `http://localhost:8788`)
   - `RECAPTCHA_SECRET`: segredo do reCAPTCHA (opcional no início)
2. Crie o schema do Better Auth no banco:
   - com a URL real do Supabase: `npx auth@latest generate`
   - ou aplique o SQL gerado e depois as colunas extras (`uid`, `country`, `locale`, `blocked`, `blockedStatus`, `currentLevel`, `attributes`, `settings`) no campo `user`.
3. Inicie: `npm start` (ou `node --import tsx src/server.ts`).
4. Teste: `curl http://localhost:8788/health`.

## Rotas

- `/api/auth/*`: endpoints do Better Auth (mesmo handler).
- `/rest/user/authenticate`: login (mapeado para `signInEmail`).
- `/rest/user/create-account`: cadastro (mapeado para `signUpEmail`).
- `/rest/user/logout`, `/rest/user/me`, `/rest/user/details`, `/rest/user/settings`.
- `/rest/settings`: configuração do sistema.

As rotas restantes (`mfa/enable`, `mfa/verify`, `verify/{uid}/{code}/{link}`,
`password/*`, `recover-password/*`, `update-attributes`, `update-settings`,
`locale/{locale}`, `sso/list`, `sso/one-tap/nonce`) ainda são TODO.
