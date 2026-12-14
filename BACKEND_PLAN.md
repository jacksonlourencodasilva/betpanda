# Plano do backend (Better Auth + Supabase + Railway)

Este é o plano para o novo backend. A stack é:

- **Better Auth** para login, sessão, 2FA, captcha e rate limit.
- **Supabase** só como Postgres (via Drizzle).
- **Railway** para hospedar a API.
- O front continua estático (Cloudflare Pages ou outro CDN).

O código da primeira fatia já está local em `backend/`:

- `backend/package.json`, `backend/.env.example`, `backend/tsconfig.json`
- `backend/src/auth.ts` (Better Auth com plugins `jwt`, `twoFactor`, `captcha` e campos extras no `user`)
- `backend/src/userRoutes.ts` (adaptadores de `/rest/user/authenticate`, `/rest/user/create-account`, `/rest/user/logout`, `/rest/user/me`, `/rest/user/details`, `/rest/user/settings`)
- `backend/src/settings.ts` (`GET /rest/settings` com as flags iniciais)
- `backend/src/server.ts` (Hono; monta `/api/auth/*` e os rotas `/rest/*`)

As rotas restantes (MFA, link de verificação, password policy/reset/validate,
recover-password, update-attributes, update-settings, locale, SSO) ainda são TODO.

Fontes de verdade:

- `API_INVENTORY.md` - o que o front chama.
- `API_CONTRACT.md` - o tráfego real e os DTOs.
- `INTEGRATIONS.md`, seção 11 - decisão de auth e mapa rota a rota.

---

## 0. Fora de escopo

Não vamos construir agora:

- KYC.
- Lançamento de jogos (poker, casino, sportsbook, racing, originals).
- PSPs, pagamentos, saque, depósito, bônus.

A base que precisa funcionar: configuração do sistema, cadastro, login, sessão,
preferências do usuário e CMS.

---

## 1. Ordem

1. Supabase (banco).
2. Better Auth (auth).
3. Rotas que o front chama (`/rest/user/*`).
4. Configuração e personalizações.
5. CMS.
6. Testes e publicação.

---

## 2. Fase 1 - Supabase (banco)

Objetivo: ter um Postgres no ar, acessível pela API.

Tarefas:

1. Criar projeto Supabase. O plano grátis dá 2 projetos.
2. Usar a conexão em modo sessão, com IPv4:
   - host: `aws-0-<regiao>.pooler.supabase.com`
   - porta: `5432`
   - URL: `postgres://...` com `?sslmode=require`
   - Nunca usar `:6543` para o app.
3. Variáveis no Railway:
   - `SUPABASE_URL` (pooler, modo sessão)
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (só para migrações)
   - `BETTER_AUTH_SECRET` (32+ bytes)
4. Gerar as tabelas do Better Auth:
   - rodar `npx @better-auth/cli generate`
   - isso cria as tabelas `auth.user`, `auth.session`, `auth.account`,
     `auth.verification`, `auth.twoFactor`, `auth.rateLimit`.
5. Aplicar as migrações com conexão sessão.

Entregável: Postgres no ar, tabelas criadas, conexão testada pelo código.

---

## 3. Fase 2 - Better Auth

Objetivo: ter o auth pronto, igual ao que está descrito em `INTEGRATIONS.md`, seção 11.

Tarefas:

1. Instalar:
   - `better-auth` (1.7.x)
   - `drizzle-orm`
   - `better-auth/adapters`
2. Criar `auth.ts` com:
   - `baseURL` apontando para `/api/auth`
   - `secret`
   - `trustedOrigins` com o domínio do front e `localhost`
   - `emailAndPassword` com verificação de e-mail obrigatória
   - `session` com `expiresIn`, `updateAge`, `cookieCache`
   - plugins: `jwt`, `twoFactor`, `captcha` (reCAPTCHA)
3. Conectar o banco com `drizzleAdapter`.
4. Montar a rota:
   - `app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))`
5. Captcha: colocar `RECAPTCHA_SECRET` no servidor. O front envia `x-captcha-token`.
6. E-mail: usar um provedor (Resend dá 3.000 por mês no grátis). Enviar:
   - verificação de e-mail
   - reset de senha
7. Personalizar o schema do Better Auth com os campos que o front pede (ver seção 4 do plano abaixo).

Entregável: rotas `/api/auth/sign-in/email`, `/api/auth/sign-up/email`,
`/api/auth/get-session`, `/api/auth/sign-out`, `/api/auth/verify-email`,
`/api/auth/with-2fa`, etc.

---

## 4. Fase 3 - Rotas que o front chama (`/rest/user/*`)

Objetivo: o front não muda. A API ganha adaptadores que traduzem `/rest/user/*`
para as rotas do Better Auth.

Tabela:

| Rota do front | Melhor Auth | O que a API faz |
|---|---|---|
| `POST /rest/user/authenticate` | `signInEmail` | aceita `email`, `password`, `deviceId`, `device`, `x-captcha-token`; responde `LoginResponse` |
| `POST /rest/user/create-account` | `signUpEmail` | aceita registro; responde `RegistrationResponse` |
| `POST /rest/user/refresh` | `getSession` + `token` (plugin JWT) | responde `{ accessToken }` |
| `GET /rest/user/logout` | `signOut` | limpa cookie e token no front |
| `GET /rest/user/me` | `getSession` | responde o uid do usuário |
| `GET /rest/user/details` | `getSession` | responde o `UserInfo` com todos os campos do front |
| `POST /rest/user/mfa/enable` | `twoFactor.enable` | habilita TOTP |
| `POST /rest/user/mfa/verify` | `twoFactor.verifyTotp` | verifica o código |
| `GET /rest/user/verify/{uid}/{code}/{link}` | verificação de e-mail | valida o código; se `link=true`, redireciona |
| `POST /rest/user/password/reset` | `resetPassword` | responde `PasswordResetResponse` |
| `GET /rest/user/recover-password/email/{email}` | `requestPasswordReset` | responde 200 e não revela se o e-mail existe |
| `GET /rest/user/password/policy` | - | responde `PasswordPolicyDescriptor` |
| `POST /rest/user/password/validate` | - | valida a senha |
| `POST /rest/user/update-attributes` | `updateUser` | grava em `user.attributes` |
| `POST /rest/user/update-settings` | `updateUser` | grava em `user.settings` |
| `GET/PUT /rest/user/settings/{key}` | - | lê e escreve `user.settings` |
| `POST /rest/user/locale/{locale}` | `updateUser` | grava `user.locale` |
| `GET /rest/user/sso/list`, `GET /rest/user/sso/one-tap/nonce` | plugins sociais / oneTap | lista vazia ou nonce |

Também implementar:

- `userUid`: 7 caracteres, formato do front (exemplo: `9QM4XN9`).
- `mfaStatus`: derivar de 2FA.
- `responseStatus`, `blockedStatus`, enums de registro.
- `deviceId` e `fingerprint` no login: gravar nos atributos.
- Throttle por settings: `loginThrottleEnabled`, `maxLoginCount`,
  `loginRequestInterval`, `loginRequestCoolDown`.

Não implementar agora (fora de escopo):

- KYC.
- `account-balances`, `level`, `referrals`, `public-profile`.
- `user-game-reward` (stream e listagem).

Entregável: todas as rotas de login, cadastro, sessão, refresh, logout, MFA,
reset de senha, verificação de e-mail e preferências.

---

## 5. Fase 4 - Configuração e personalizações

Objetivo: o sistema consegue ser ligado e o usuário pode mudar preferências.

Tarefas:

1. Implementar `GET /rest/settings` com as 106 flags listadas em
   `INTEGRATIONS.md`, seção 6. Exemplo de valores iniciais:
   - `casinoEnabled: true`
   - `sportsbookEnabled: true`
   - `pokerEnabled: true`
   - `racingEnabled: false`
   - `originalsEnabled: false`
   - `vouchersEnabled: false`
   - `bonusEnabled: false`
   - `sportsbookProvider: "BETBY"`
   - `sessionAuth: false`
   - `tokenLoginEnabled: false`
   - `emailSignupAvailable: true`
   - `phoneSignupAvailable: false`
   - `mfaEnabled: true`
   - `loginThrottleEnabled: true`
2. Implementar o schema do usuário com:
   - `uid` (7 caracteres)
   - `country`
   - `locale`
   - `blocked`, `blockedStatus`
   - `attributes` (jsonb)
   - `settings` (jsonb)
   - `currentLevel`
3. Conectar as rotas de preferências já mapeadas na Fase 3:
   - `update-attributes`
   - `update-settings`
   - `GET/PUT /user/settings/{key}`
   - `POST /user/locale/{locale}`
4. Se `sessionAuth=true`, o cookie HttpOnly vira obrigatório e o 401 é terminal.

Entregável: o front consegue ligar o sistema pela config, escolher idioma,
editar atributos e ver o nível atual do usuário.

---

## 6. Fase 5 - CMS

Objetivo: o conteúdo continua vindo do Strapi ou Contentful.

Decisão: manter o CMS externo. O front já sabe consumir.

Tarefas:

1. Manter `strapiApiUrl` no `GET /rest/settings`.
2. No deploy, apontar `strapiApiUrl` para o host real do Strapi (exemplo:
   `https://cms.exemplo.com`).
3. Os modelos usados ficam listados em `API_INVENTORY.md`, seção 5:
   landing-page, casino-page, poker-page, info-page, footer, global,
   profile-page, popup-*, side-menu-content, promo-page, user-level,
   news-article, news-page-banner, onboarding-page, app-landing-page,
   referrals-banner, not-found-page.
4. Não criar código novo para o CMS na primeira fase.

Se quiser migrar o CMS para o Supabase depois, é outra fase.

---

## 7. Fase 6 - Validação

Checklist de teste:

1. Cadastro com e-mail.
2. Verificação de e-mail (link com 3 segmentos).
3. Login com captcha correto.
4. Login com captcha errado (deve falhar).
5. Refresh com cookie.
6. Logout.
7. Login com senha errada.
8. Reset de senha por e-mail.
9. Habilitar 2FA e verificar com TOTP.
10. Preferências: locale, attributes, settings.
11. Config: ligar/desligar produto pelo `GET /rest/settings`.
12. Cookie de sessão do front aceita o nome que o Better Auth gera.

Entregável: fluxo de cadastro, login, sessão e preferências funcionando
com o front real.

---

## 8. Resumo

| Fase | O que | Custo aproximado |
|---|---|---|
| 1 - Supabase | banco + tabelas | 0 (grátis) |
| 2 - Better Auth | auth, 2FA, captcha | 500–800 linhas |
| 3 - Rotas | adaptadores `/rest/user/*` | 810–1.420 linhas |
| 4 - Config e preferências | settings, schema do usuário | 400–700 linhas |
| 5 - CMS | nada de código | 0 |
| 6 - Validação | testes manuais | tempo |

Total estimado: ~2.000–3.000 linhas novas, contra 25.000–50.000 da versão original.
