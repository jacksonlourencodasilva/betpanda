# Integrações externas e o que um backend novo precisa criar

Este documento responde a três perguntas:

1. Quais serviços externos o front-end recuperado precisa para funcionar.
2. Que contrato o seu backend tem de cumprir para cada um.
3. Quanto código você escreve e quanto já vem pronto em SDK.

Fontes: `API_INVENTORY.md` (contrato do front), `API_CONTRACT.md` (tráfego real da conta
de teste), `build/site/rest/settings` (configuração real do operador) e as 95 origens
externas em `build/external/`.

> **Sobre as estimativas.** As contagens de linhas são ordem de grandeza para uma
> implementação funcional, não para um produto final. Base: as rotas e DTOs que o front
> realmente chama. Uma versão de produção com auditoria, limites, testes e backoffice
> costuma dobrar o número.

---

## 1. Resumo

| | Quantidade |
|---|---|
| Serviços externos identificados | 18 |
| Obrigatórios para o site abrir e logar | 8 |
| Obrigatórios para depositar e jogar | 5 |
| Opcionais (ligados por flag em `settings`) | 5 |
| Integrações com SDK oficial pronto | 11 |
| Integrações só com JS de fornecedor ou contrato comercial | 7 |
| Código próprio estimado (núcleo + cola) | 25.000 – 50.000 linhas |

A regra geral: **quase nada de protocolo você escreve à mão**. Você escreve o *contrato*
que este front espera (as rotas de `API_INVENTORY.md`) e a *cola* com cada fornecedor.
A parte grande é o núcleo: autenticação, carteira, pagamentos e bônus.

---

## 2. Fluxo geral

```
Navegador (front recuperado)
   |
   | 1. GET /rest/settings        -> liga/desliga tudo (106 campos)
   | 2. GET /rest/settings/...     -> moedas, limites, KYC, tema
   v
SEU BACKEND  (/rest)  <---->  Postgres/MySQL (usuário, carteira, pagamentos, bônus)
   |                                  |
   | 3. chamadas assinadas            | 4. webhooks (depósito, KYC, aposta)
   v                                  v
Fornecedores: Betby, agregador de cassino, PaymentIQ/cryptochill/onramper, Mati, Novacloud
```

O front **nunca** fala com um fornecedor de dinheiro diretamente. Ele recebe do seu backend
uma URL de launch e um token. Só estes falam direto do navegador:

| Fala direto do navegador | Por quê |
|---|---|
| Flipt (`flags.betpanda.io`) | snapshot de flags, leitura pública |
| FingerprintJS (`fp.betpanda.io`) | gera o `requestId` no cliente |
| reCAPTCHA, GA4, GTM, Amplitude, pixels | scripts de terceiros no `<head>` |
| Novacloud (`eu.novacloud.one`, `wss://.../ws`) | gamificação embutida, recebe token do seu backend |
| CloudWatch RUM | telemetria, usa identity pool Cognito |
| LiveChat / Freshchat / Zendesk | widget de chat |
| Strapi (`/cms`) | CMS, pode ser proxy do seu backend |

---

## 3. Tabela mestra

Esforço = linhas de código **suas** (backend). "SDK" = o que já existe pronto.

| # | Integração | Obrig.? | O que você escreve | LoC | SDK pronto |
|---|---|---|---|---|---|
| 1 | Flipt (feature flags) | Sim | nada, ou um mock com o mesmo JSON | 0–300 | Oficial: `@flipt-io/flipt-client-js` (front), `flipt-client-node/go/java` (server) |
| 2 | Strapi CMS | Sim | configurar 20 modelos + proxy `/cms` | 300–800 | Não precisa: REST/GraphQL |
| 3 | FingerprintJS Pro | Sim | endpoint que valida `requestId` | 120–250 | Oficial: `@fingerprintjs/fingerprintjs-pro` + Server API |
| 4 | reCAPTCHA v3 | Sim | `siteverify` no login/registro | 80–150 | Oficial (HTTP), libs de comunidade |
| 5 | E-mail e SMS (verificação, reset) | Sim | fila + templates + tokens | 500–1.200 | Oficial: SendGrid/Resend/AWS SES, Twilio |
| 6 | Web Push (VAPID) | Sim | `GET /notifications/key`, subscribe/unsubscribe, envio | 300–600 | Oficial: `web-push` (Node) |
| 7 | Analytics (GA4, GTM, Amplitude, pixels) | Sim* | repassar ids no settings; opcional Measurement Protocol | 150–400 | Oficial: `react-ga4`, `@amplitude/analytics-*` |
| 8 | CloudWatch RUM | Sim* | emitir `window.GLOBAL_CLOUDWATCH_*` + identity pool Cognito | 50–150 | Oficial: `aws-rum-web`, `@aws-sdk/client-cognito-identity` |
| 9 | Mati / Metamap (KYC) | Sim (aqui ligado) | sessão KYC, webhook de status, gate em depósito/saque | 500–1.000 | Widget JS do fornecedor + REST API |
| 10 | Betby (sportsbook) | Sim | launch JWT, proxy de API, carteira (bet/win/rollback) | 1.500–3.500 | **Só** `bt-renderer.min.js` + contrato comercial |
| 11 | Agregador de cassino | Sim | catálogo, `launch`, `launch-demo`, wallet | 1.200–2.500 | Contrato do agregador (Blink/similar) |
| 12 | PaymentIQ | Não (não ativo aqui) | cashier token, rotas `/payments/*`, webhooks | 1.500–3.000 | `paymentiq-cashier-bootstrapper` (front) + Merchant API |
| 13 | cryptochill (cripto) | **Sim — único PSP ativo** | criar endereço, contexto de depósito, webhook | 600–1.200 | REST API própria do fornecedor |
| 14 | Onramper (compra de cripto) | Opcional | `GET /onramper/launch/{moeda}` | 150–300 | Widget JS + API de quotes |
| 15 | Novacloud (gamificação) | Sim (aqui ligado) | `GET /user/widget-authentication`, proxy/WS | 600–1.200 | Widget JS + API do fornecedor |
| 16 | LiveChat / Freshchat / Zendesk | Opcional | chaves no settings, JWT de SSO (Zendesk) | 100–300 | Widgets oficiais; Zendesk JWT é seu |
| 17 | Google One Tap / Facebook SSO | Opcional | validar id_token / access_token | 300–600 | Oficial: `google-auth-library`, SDK FB |
| 18 | CoinGecko (preços) | Sim* | cache de cotações por moeda | 150–300 | API pública REST (ou `settings.currencies[].cryptoPrices`) |

`*` = o front funciona sem, mas perde telemetria, preços ou login social.

**Fora da lista, mas no código:** Glife (poker), Latrobet (racebook), Ultraplay/Saba/Song88
(sportsbook alternativo), Maya Mini App, Blink (lobby de cassino). Todos estão desligados
nesta configuração (`pokerEnabled=false`, `racingEnabled=false`, `sportsbookProvider=BETBY`).
Se você não ligar as flags, não precisa implementar.

---

## 4. Detalhe por integração

### 4.1 Flipt — feature flags

- **Como o front usa:** busca snapshot inteiro no boot e guarda em memória.
  `GET /internal/v1/evaluation/snapshot/namespace/default`.
- **Capturado real:** 3,8 KB, cabeçalhos `x-flipt-accept-server-version: 1.47.0`,
  `x-flipt-environment: betpanda`, corpo `{"namespace":{"key":"default"},"flags":[...]}`.
- **Contrato que você deve cumprir:** devolver `flags[]` com `key`, `enabled`, `type`,
  `variants[]`. O front só lê `enabled` das chaves que conhece (`refer-a-friend`,
  `rake back`, `rewards-hub`).
- **Chaves de config:** `NANO_PLAYER_FRONTEND_FLIPT_URL`, `NANO_PLAYER_FRONTEND_FLIPT_ENVIRONMENT`.
- **Você cria do zero:** nada, se hospedar Flipt. **Alternativa:** um `GET` de 30 linhas
  que devolve JSON fixo. `ENABLE_FEATURE_FLAGS` não existe: chave ausente = flag desligada.
- **Esforço:** 0 a 300 linhas.

### 4.2 Strapi (CMS)

- **Como o front usa:** `strapiApiUrl` = `/cms`. Busca páginas de promo, páginas de esporte,
  conteúdo dinâmico e banners (`general.betby-banner`).
- **Rotas observadas:** `GET /cms/promo-pages`, `GET /cms/sports-pages`.
- **Modelos esperados:** 20 (ver `API_INVENTORY.md` seção 5).
- **SDK:** não precisa. Strapi é REST. O front usa `contentful` só no modo Contentful.
- **Você cria:** o projeto Strapi com os content-types, ou o proxy `/cms` para o Strapi real.
- **Esforço:** 300–800 linhas de schema/config. Conteúdo é operação, não código.

### 4.3 FingerprintJS Pro

- **Config real:** `fingerprintDomain=fp.betpanda.io`, `fingerprintPublicKey=CUg8OobrwnSZYDqaFy5N`,
  `fingerprintEnabled=true`.
- **Como o front usa:** gera `visitorId` e manda junto no login/registro. No corpo real do
  `POST /rest/user/authenticate` vêm `deviceId` e `fingerprint`.
- **O que você escreve:** no login, chamar a Server API do fornecedor com o `requestId` e
  comparar `visitorId`/confiança. Bloquear ou exigir 2FA quando a confiança cair.
- **SDK:** `@fingerprintjs/fingerprintjs-pro` (front). Server API é HTTP simples.
- **Esforço:** 120–250 linhas.

### 4.4 reCAPTCHA v3

- **Config real:** `reCaptchaSettings.enabled=true`,
  `siteKey=6LfuwEkrAAAAAKJn2Eo7w-LhphI7zuR8TpCR3mRP`.
- **Como o front usa:** manda o token no cabeçalho `x-captcha-token`. Isso aparece no
  registro real capturado.
- **O que você escreve:** `POST https://www.google.com/recaptcha/api/siteverify` com
  `secret` + token + IP, checar `score` e `action`.
- **SDK:** HTTP oficial; não há SDK que valha a pena.
- **Esforço:** 80–150 linhas.

### 4.5 E-mail, SMS e push

- **O front espera:** verificação de e-mail (`/verifylink`), reset de senha
  (`/playnow/resetpassword`), verificação de telefone, e push do navegador.
- **Push, contrato exato:** `GET /rest/notifications/key` devolve a chave pública VAPID;
  `POST /notifications/subscribing` e `/unsubscribing` guardam a subscription.
  O service worker (`sw.js?v=BUILD_ID`) recebe o evento.
- **SDK:** `web-push` (Node), `@sendgrid/mail` ou `resend`, `twilio`. Todos oficiais.
- **Esforço:** e-mail 300–700, SMS 150–300, push 300–600.

### 4.6 Analytics e telemetria

- **Config real:** `googleAnalyticsId=G-M7E3WDXGSQ`, `amplitudeApiKey` preenchida,
  `customScripts` com GTM (`betpanda_gtm_...js`), LiveChat e Novacloud.
- **Como o front usa:** scripts carregados por `customScripts`. O backend não participa,
  exceto se você quiser eventos de servidor (compra, depósito).
- **CloudWatch RUM:** lê `window.GLOBAL_CLOUDWATCH_APP_ID`, `..._IDENTITY_POOL_ID`,
  `..._REGION`, `..._SAMPLE_RATE`. Você precisa de um app monitor RUM e um identity pool
  Cognito não autenticado.
- **SDK:** `aws-rum-web`, `@aws-sdk/client-cognito-identity`, `react-ga4`, `@amplitude/*`.
- **Esforço:** 50–150 (RUM) e 150–400 (eventos de servidor).

### 4.7 Mati / Metamap (KYC)

- **Config real:** `matiEnabled=true`,
  `matiClientId=6937e08bf53b06f61b5d801a:6937e08bc2685d3fb0b38b48`.
- **Como o front usa:** carrega `web-button.getmati.com/button.js` ou
  `NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL`. Abre o fluxo de documentos.
- **O que o backend faz:** cria a sessão de verificação com seu `clientId` e `secret`,
  recebe o webhook (`verified` / `rejected` / `pending`), grava `kycStatus` no usuário e
  libera depósito/saque. O front lê o status em `GET /rest/user/details`.
- **Regras que precisam existir:** `kycOnDepositRequired`, `kycOnWithdrawRequired`,
  `kycOnPlayRequired`, `maxVerificationAttempts`. Nesta conta todas estão `false`, mas
  `matiEnabled=true`.
- **SDK:** widget do fornecedor; a API é REST própria.
- **Esforço:** 500–1.000 linhas (sessão, webhook, máquina de estados, bloqueios).

### 4.8 Betby (sportsbook) — a integração mais pesada

- **Config real:** `sportsbookProvider=BETBY`, script `betpanda.sptpub.com/bt-renderer.min.js`.
- **Resposta real de `GET /rest/sportsbook/betby/launch/USDT/pt`:**

  ```json
  {
    "config": { "brand_id": "2384090534298923008", "themeName": "betpanda3",
                "currency": "USD", "stickyTop": 64, "betSlipOffsetRight": 110 },
    "token": "<JWT ES256 assinado>"
  }
  ```

- **O que você precisa fazer:**
  1. Assinar um JWT ES256 com a chave que a Betby entrega (claims: usuário, moeda, idioma, exp).
  2. Devolver `config` + `token` no formato acima.
  3. Expor um **proxy de API** (`apiUrl`) que a Betby chama: histórico de apostas,
     favoritos, eventos. A Betby aponta para o seu domínio.
  4. Implementar a **carteira seamless**: `bet`, `win`, `rollback`, `balance` com
     idempotência por `transaction_id`. Erro aqui = aposta perdida ou dinheiro duplicado.
  5. Tratar os eventos do renderer (`onLogin`, `onRegister`, `onRecharge`, `onRouteChange`).
- **SDK:** **não existe SDK público de servidor**. Você recebe `bt-renderer.min.js` e a
  documentação de integração no contrato. Sem contrato assinado, não há como testar.
- **Esforço:** 1.500–3.500 linhas. É o item que mais consome tempo.

### 4.9 Agregador de cassino

- **Como o front usa:** `GET /rest/casino/v2/studio-games` (catálogo, capturado),
  `GET /rest/casino/launch/{gameId}/{moeda}/{mobile}/{locale}` e
  `GET /rest/casino/launch-demo/...` (devolvem `url`).
- **Registro real (studio-games):**

  ```json
  { "studios": [{ "id": 220, "name": "Betpanda", "popular": true }],
    "games": [{ "id": 37028, "name": "Loop", "display": "EMBEDDED",
                "imageUrl": "https://.../loop.jpg", "gameType": "OTHER" }] }
  ```

- **O que você cria:** catálogo de jogos, categorias, jackpots, e o launch que devolve a
  URL do fornecedor com token de sessão. Mais uma carteira (transfer ou seamless).
- **SDK:** nenhum público. Contrato do agregador. Cada agregador (Blink, SoftSwiss, etc.)
  tem API própria.
- **Esforço:** 1.200–2.500 linhas.

### 4.10 Pagamentos

O front tem **uma** interface de pagamentos e vários fornecedores atrás dela.

- **Contrato:** `GET /rest/payments/methods` devolve `moeda -> PaymentMethod[]`.
  Campos reais por método: `provider`, `code`, `displayName`, `addressRequired`,
  `destinationTag`, `depositEnabled`, `withdrawEnabled`, `networksEnabled`,
  `zeroNetworkFee`, `canReuseAddress`, `requireKycOnDeposit`.
- **Real desta conta:** 13 moedas, 13 métodos, **um único provider: `cryptochill`** —
  SAND, SHIB, DOGE, USDT, uBTC, SOL, TON, BNB, XRP, ETH, LTC, USDC, TRX.
  Ou seja: dá para subir o produto só com um PSP cripto e nenhum cartão.
- **Depósito:** `GET /payments/deposit/context/{provider}/{method}/{moeda}` →
  `{minDeposit, maxDeposit, providerProperties, kycRequired, isFirstTimeDeposit}`;
  `POST /payments/payment-dialog/{provider}` cria o pagamento e devolve `uid` + `payment`;
  `POST /payments/deposit/perform/{paymentId}` confirma.
- **Saque:** `GET /payments/withdraw/context/...`, `POST /payments/withdraw/{provider}`,
  `GET /payments/withdraw/cancel/{paymentId}`.
- **Lista:** `POST /payments/list-projections` (chamado 46 vezes na captura, é a tela de
  transações; paginado).
- **Status:** `INITIATED`, `PENDING`, `SETTLING`, `COMPLETED`, `FAILED`, `CANCELED`,
  `RESOLVED` (enum `PaymentStatus`). Todo PSP precisa de webhook que leve a um desses.
- **PaymentIQ:** existe no front (`paymentiq-cashier-bootstrapper`, npm) mas **não está
  ativo nesta conta**. Só implemente se quiser cartão/PIX/boleto. Você gera o token do
  merchant e as rotas de apoio.
- **Onramper:** só `GET /onramper/launch/{moeda}`, liberado por `onramperCurrencies`.
- **SDKs:** `paymentiq-cashier-bootstrapper` (front). Merchant API da PaymentIQ é
  documentada e estável. cryptochill, coinpayments, nowpayments: REST + webhook, sem SDK
  oficial relevante.
- **Esforço:** PaymentIQ 1.500–3.000, PSP cripto 600–1.200, onramper 150–300.

### 4.11 Novacloud (gamificação)

- **Como o front usa:** script `static.novacloud.one/widget-react/nova-gamification-react.js`,
  widget `nova-component-inject.js` (variável `novaRaffle`), API em `eu.novacloud.one` e
  WebSocket `wss://eu.novacloud.one/ws`.
- **Rotas que o **seu** backend precisa:** `GET /rest/user/widget-authentication` devolve
  `[{token, authenticationRequired, variableName, error}]` (capturado com token GUID).
  É assim que o widget sabe quem é o usuário.
- **Rotas do fornecedor** (ele mesmo responde): `api/widgets/visibility`,
  `api/v1/players/identity`, `api/v1/races/active`, `api/v1/spin-the-wheel/wheels`,
  `api/v2/challenge-progress`, `api/raffles/tickets/unseen`.
- **SDK:** widget JS do fornecedor + token seu. Não há SDK de servidor público.
- **Esforço:** 600–1.200 linhas (token, proxy opcional, eventos de mérito).

### 4.12 Chat e suporte

- **Config:** `zendeskEnabled`, `zendeskKeyId`, `zendeskWidgetKey`,
  `zendeskSharedSecret` (o front mostra se está configurado), `freshChatEnabled`,
  `freshChatHost`, `freshChatWidgetSiteId`, `freshChatWidgetToken`.
- **O que só você faz:** o **JWT de SSO do Zendesk** (`name`, `email`, `external_id`).
- **SDK:** widgets oficiais; JWT é 30 linhas com `jsonwebtoken`.
- **Esforço:** 100–300.

### 4.13 SSO (Google One Tap, Facebook, Maya)

- **Como o front usa:** `googleOneTapSettings`, `facebookAppId` (hoje vazios/desligados),
  `GET /rest/user/sso/list`, `POST /rest/user/authenticate` com `verification`.
- **O que você escreve:** validar o `id_token` do Google (`google-auth-library`) e o
  `access_token` do Facebook, casar com usuário ou criar conta.
- **Esforço:** 300–600.

### 4.14 CoinGecko e preços

- **Como o front usa:** `settings.currencies[].cryptoPrices` já vem com taxa por moeda
  (`EUR`, `USD`), e o front também consulta `api.coingecko.com` e `coin-images.coingecko.com`.
- **O que você escreve:** um job que atualiza taxas e as serve no `/settings`, com cache.
- **SDK:** API REST pública; lib `coingecko-api` de comunidade. Chamada direta basta.
- **Esforço:** 150–300.

---

## 5. O que você cria do zero (núcleo do backend)

Isto não é integração: é o produto. O front não abre sem essas rotas.

| Módulo | Responsabilidade | LoC |
|---|---|---|
| Auth e sessão | login, registro, refresh em cookie, logout, 2FA, reset, verificação, throttle | 2.500–4.000 |
| Usuário e perfil | dados, endereço, limites, preferências, `details` | 800–1.500 |
| Carteira e ledger | saldo por moeda, partidas dobradas, bloqueios, conversão | 2.000–3.500 |
| Pagamentos | métodos, contexto, depósito, saque, projections, webhooks, conciliação | 4.000–7.000 |
| Bônus | ofertas, claim, wagering, cancelamento, `next-rewards`, histórico | 3.000–5.000 |
| Cassino | catálogo, categorias, jackpots, launch, wallet | 1.500–2.500 |
| Sportsbook | launch, proxy, carteira, histórico | 1.500–3.500 |
| Transações | `POST /transaction/list`, transferência entre jogadores, filtros | 800–1.500 |
| Notificações | mensagens, marcar lido, SSE `GET /user-game-reward/stream`, push | 1.200–2.000 |
| Settings e i18n | os 106 campos, `/rest/translations`, moedas, países | 800–1.500 |
| Recompensas | `user-game-reward/*`, proxy da gamificação | 600–1.200 |
| CMS | Strapi ou equivalente | 300–800 |
| Backoffice | operador cria bônus, vê pagamentos, aprova saque, ajusta saldo | 3.000–6.000 |
| Infra | migrações, seed, observabilidade, rate limit, idempotência | 800–1.500 |

**Total do núcleo: 22.000 – 40.000 linhas.** Somando a cola das integrações
(5.000–10.000), o intervalo de 25.000–50.000 do resumo se confirma.

> Se você usar Better Auth para login (§11), a linha "Auth e sessão" cai de
> 2.500–4.000 para 700–1.200, e o total do núcleo vai a ~20.000–36.000.

Referência de tempo, uma pessoa sênior, meio período de produto: 6 a 10 meses para o núcleo
com pagamentos reais e esportes. Só o fluxo "abrir site, logar, ver saldo, depositar e jogar
um slot" sai em 6 a 10 semanas.

---

## 6. `GET /rest/settings` — o contrato que liga tudo

É o primeiro `GET` do app. 106 campos. Sem ele o front não renderiza. Campos que controlam
integrações (valores reais desta conta entre parênteses):

```
casinoEnabled=true          sportsbookEnabled=true      pokerEnabled=false
originalsEnabled=true       racingEnabled=false         vouchersEnabled=true
bonusEnabled=true           mfaEnabled=true             matiEnabled=true
matiClientId=<id>           fingerprintEnabled=true     fingerprintDomain=fp.betpanda.io
fingerprintPublicKey=<pk>   reCaptchaSettings{enabled,siteKey,actions}
googleOneTapSettings{...}   facebookAppId=""            zendeskEnabled=false
zendeskWidgetKey=""         zendeskSharedSecretConfigured=false
freshChatEnabled=false      pushNotificationsEnabled=true
googleAnalyticsId=G-...     amplitudeApiKey=<key>       useAmplitude
thirdPartyTrackingParams    acquisitionScript           customScripts (multilinha)
strapiApiUrl=/cms           contenfulSpaceId=""         contentfulAccessToken=""
sportsbookProvider=BETBY    sportsbookConfig.providers[].pathname
onramperCurrencies          currencies[] (com cryptoPrices)
kycOnDepositRequired=false  kycOnWithdrawRequired=false kycOnPlayRequired=false
transferLimits[]            loginThrottleEnabled=true   tokenLoginEnabled=false
widgets[{nameId,scriptUrl,variableName}]
```

O arquivo completo e real está em `build/site/rest/settings` (34 KB) e descrito em
`API_INVENTORY.md` seção 7.

---

## 7. Variáveis de ambiente

Do front (build):

| Variável | Para quê |
|---|---|
| `NANO_PLAYER_FRONTEND_STRAPI_URL` | força a URL do Strapi |
| `NANO_PLAYER_FRONTEND_CSS_URL` | força o CSS de tema |
| `NANO_PLAYER_FRONTEND_FLIPT_URL` | URL do Flipt |
| `NANO_PLAYER_FRONTEND_FLIPT_ENVIRONMENT` | environment do Flipt |
| `NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL` | script do KYC |
| `NANO_PLAYER_FRONTEND_ROUTES` | rotas extras em runtime (JSON) |
| `NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL`, `SW_BUILD_ID`, `BASE_URL` | KYC, service worker, base |

Globais em `window` que o **seu HTML** precisa emitir, senão o recurso fica desligado:

```html
<script>
  window.GLOBAL_FLIPT_URL = "https://flags.seudominio";
  window.GLOBAL_FLIPT_ENVIRONMENT = "producao";
  window.GLOBAL_METAMAP_SCRIPT_URL = "https://web-button.getmati.com/button.js";
  window.GLOBAL_CLOUDWATCH_APP_ID = "...";
  window.GLOBAL_CLOUDWATCH_IDENTITY_POOL_ID = "eu-west-1:...";
  window.GLOBAL_CLOUDWATCH_REGION = "eu-west-1";
  window.GLOBAL_CLOUDWATCH_SAMPLE_RATE = "0.1";
  window.GLOBAL_LOADER_IMAGE = "/preloader.png";
  window.GLOBAL_LOADER_WIDTH = "64px";
</script>
```

O widget da Novacloud não lê chave do `window`: recebe o token do seu
`GET /rest/user/widget-authentication`. As globais de loader são só cosméticas.

Do seu backend: segredo de JWT, DSNs de banco, `RECAPTCHA_SECRET`, `FINGERPRINT_SECRET_KEY`,
`MATI_SECRET`, `BETBY_PRIVATE_KEY`, `BETBY_BRAND_ID=2384090534298923008`,
`PAYMENTIQ_MERCHANT_ID`/`KEY`, `CRYPTOCHILL_API_KEY`, `ONRAMPER_API_KEY`,
`NOVACLOUD_API_KEY`, `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`, `ZENDESK_JWT_SECRET`.

Guarde em `.env`, nunca no repositório. `app/public/config/config.json` tem só `baseUrl`.

---

## 8. O que já existe pronto, em resumo

**Você não escreve protocolo para:** Flipt, Fingerprint, reCAPTCHA, Contentful/Strapi,
GA4/Amplitude, RUM, e-mail, SMS, push, CoinGecko, chat. Todos têm SDK ou API estável.

**Você escreve à mão, sem escapatória:** carteira/ledger, bônus com wagering, máquina de
estados de pagamento, conciliação, idempotência de webhook, backoffice. Nenhum SDK resolve
isso, porque é a sua regra de negócio.

**Depende de contrato comercial (sem SDK público):** Betby, agregador de cassino, Novacloud,
PaymentIQ como merchant, Mati. Você precisa da conta e das chaves antes de escrever a cola.
Comece pedindo essas cinco.

**Atenção:** os contratos de rota deste documento vêm de engenharia reversa do front
(`API_INVENTORY.md`) e do tráfego real (`API_CONTRACT.md`). São fiéis ao que o front pede,
mas os DTOs internos de cada fornecedor vêm do contrato deles, não do front.

---

## 9. Ordem sugerida

| Fase | Entrega | Semanas |
|---|---|---|
| 1 | `/rest/settings` + auth + sessão: o front abre e loga | 2–3 |
| 2 | usuário, nível, saldo, transações vazias | 1–2 |
| 3 | Flipt/chaves, CMS mínimo, i18n | 1–2 |
| 4 | 1 PSP cripto (cryptochill): depósito e webhook | 2–4 |
| 5 | agregador de cassino: catálogo + launch | 2–4 |
| 6 | Betby: launch JWT + proxy + carteira | 4–8 |
| 7 | bônus e wagering | 3–5 |
| 8 | saque, KYC (Mati), push, backoffice | 4–8 |

Ao fim da fase 4 você já tem um cassino que recebe dinheiro. Ao fim da 6, o produto completo
desta configuração.

---

## 10. Checklist antes de codar

- [ ] Contrato e chaves da Betby (brand_id, chave de assinatura ES256, doc do proxy).
- [ ] Contrato do agregador de cassino (launch, wallet, catálogo).
- [ ] Conta PaymentIQ (merchant) ou decisão de ir só de cripto.
- [ ] Conta cryptochill (ou outro PSP cripto) com webhook.
- [ ] Conta Mati/Metamap com `clientId` e `secret`.
- [ ] Deploy do Flipt com o namespace `default` e as flags usadas.
- [ ] Strapi com os 20 content-types.
- [ ] Chave FingerprintJS Pro e domínio próprio (`fp.*`).
- [ ] Site key e secret do reCAPTCHA.
- [ ] Par VAPID para push.
- [ ] Provedor de e-mail e SMS.
- [ ] App monitor CloudWatch RUM + identity pool Cognito (opcional).
- [ ] Novacloud: chave e documentação do widget (opcional nesta fase).

---

## 11. Auth: Better Auth + Supabase Postgres

Decisão: **o login é seu, com Better Auth, e o Supabase é só o Postgres.** Não use o
Supabase Auth. O front espera sessão em cookie com `accessToken` separado; o Better Auth
faz isso desde o início, e você não paga por usuário ativo nem tem limite de e-mail.

### 11.1 Desenho

```
Navegador
   |  POST /rest/user/authenticate      (x-captcha-token, deviceId)
   v
SUA API (Railway)  /rest/user/*  --adaptador-->  auth.api.*  (Better Auth 1.7.x)
   |                                                   |
   |  cookie better-auth.session_token (HttpOnly)       |  Drizzle
   v                                                   v
Postgres (Supabase)  <-- schema "auth": user, session, account, verification, twoFactor
                     <-- schema "public": carteira, bônus, pagamentos, KYC
```

O Better Auth roda no mesmo processo da API. Não é serviço separado, não é SaaS, não
custa por usuário. A sessão fica no seu banco.

### 11.2 Por que não o Supabase Auth

| Critério | Better Auth | Supabase Auth |
|---|---|---|
| Sessão em cookie | nativa | precisa adaptar |
| `accessToken` + refresh separados | plugin JWT + sessão | JWT só |
| 2FA TOTP (`/user/mfa/*`) | plugin `two-factor` | nativo |
| Captcha no login/reset | plugin `captcha` | você faz |
| Tabela de usuário | sua, com seus campos | schema `auth.users` |
| Limite de e-mail (grátis) | o seu provedor | 2 por hora |
| Usuário por mês | nenhum | 50k, depois paga |
| Manutenção de segurança | sua | do Supabase |

O custo real: você atualiza a lib, guarda o segredo e cuida do backup. Em troca, o
usuário é seu, no seu banco, no formato que o front pede.

### 11.3 Mapa rota a rota

Só as rotas de identidade. Carteira, bônus e pagamentos não entram aqui.

| Rota do front | Better Auth (`auth.api.*`) | O que você acrescenta |
|---|---|---|
| `POST /user/authenticate` | `signInEmail` | captcha, `deviceId`, `device`, `noOfLogin`, `blocked` |
| `POST /user/refresh` | `getSession` + `token` (plugin JWT) | devolve `{ accessToken }` |
| `GET /user/logout` | `signOut` | limpa cookie e `localStorage.token` no front |
| `POST /user/create-account` | `signUpEmail` | `userUid`, `country`, `locale`, e-mail de verificação |
| `GET /user/details` | `getSession` | monta o `UserInfo` (ver 11.4) |
| `GET /user/me` | `getSession` | devolve `ResolvedUid` |
| `POST /user/mfa/enable` | `twoFactor.enable` | TOTP/OTP conforme `MultiFactorAuthProvider` |
| `POST /user/mfa/verify` | `twoFactor.verifyTotp` | grava `mfaStatus` |
| `GET /user/verify/{uid}/{code}/{link}` | `verifyEmail` | link de 3 segmentos, renderização quando `link=true` |
| `POST /user/password/reset` | `resetPassword` | token no corpo, resposta `PasswordResetResponse` |
| `GET /user/recover-password/email/{email}` | `requestPasswordReset` | sempre 200, não revela se o e-mail existe |
| `POST /user/password/validate` | — | regra própria (Better Auth só tem tamanho mínimo) |
| `GET /user/password/policy` | — | devolve `PasswordPolicyDescriptor` do `settings` |
| `POST /user/authenticate/token` | `bearer` / one-time token | só se `tokenLoginEnabled=true` |
| `POST /user/authenticate/sso` | `signInSocial` | Google/Facebook, se ligados |
| `GET /user/sso/list` | — | lista vazia quando nada está ligado (real: `[]`) |
| `GET /user/sso/one-tap/nonce` | one-tap plugin | nonce para o Google One Tap |
| `POST /user/update-attributes` | `updateUser` | campos livres em `user.attributes` (jsonb) |
| `POST /user/update-settings` | `updateUser` | `user.settings` (jsonb), inclui `noOfLogin` |
| `GET/PUT /user/settings/{key}` | — | leitura/escrita no jsonb |
| `POST /user/locale/{locale}` | `updateUser` | `user.locale` |
| `GET /user/kyc-started` | — | flag `kycStartedAt` |
| `POST /user/request-principal-verification` | — | dispara e-mail/SMS, grava `principalVerified` |

Fora do Better Auth, e continua seu: `account-balances`, `level`, `referrals`,
`public-profile`, `user-journey`, `widget-authentication`, `zendesk/jwt`.

### 11.4 Contrato real do login

Pedido real capturado (`API_CONTRACT.md`, `POST /rest/user/authenticate`):

```json
{
  "appMode": "NONE",
  "email": "<email>",
  "password": "<REDACTED>",
  "generateLoginToken": false,
  "device": "Windows",
  "deviceId": "df8277de59d3201b82bc5b9c9de7902f",
  "verification": "EMAIL"
}
```

Cabeçalho obrigatório: `x-captcha-token`. Resposta real (517 B):

```json
{
  "user": {
    "userUid": "9QM4XN9",
    "blocked": false,
    "emailVerified": true,
    "newUser": false,
    "blockedStatus": "NONE",
    "attributes": { "preferredFiatExchangeCurrency": "USD" },
    "responseStatus": "SUCCESS",
    "userSettings": { "noOfLogin": "2" },
    "email": "<email>",
    "kycVerified": false,
    "country": "BR",
    "locale": "pt",
    "kycStatus": "NOT_STARTED",
    "kycFunctions": [],
    "currencies": [],
    "mfaStatus": "DISABLED",
    "phoneNumberVerified": true,
    "principalVerified": true,
    "oneTimeTokenLogin": false,
    "currentLevel": 0
  }
}
```

Repare: a resposta **não** traz `accessToken` na captura; o token vai no cookie e o
front chama `/user/refresh`. O `userUid` tem 7 caracteres maiúsculos (`9QM4XN9`) e é
público (aparece em `/user/public-profile/{uid}`). Não use o `id` interno do Better Auth
como `userUid`.

`GET /rest/user/details` devolve o mesmo objeto com `loggedIn: true` e a lista
`currencies[]` (13 moedas com `code`, `fractionalDigits`, `prefixSymbol`, etc.).

### 11.5 Cookie e token

O front guarda `token` em `localStorage` e manda `Authorization: Bearer <jwt>`. O refresh
vem em cookie HttpOnly. Um 401 numa rota do player dispara `POST /user/refresh` uma vez.
Com `settings.sessionAuth=true`, o 401 é terminal (não tenta refresh).

Configuração que casa com isso:

```ts
session: {
  expiresIn: 60 * 60 * 24 * 30,      // 30 dias
  updateAge: 60 * 60 * 24,           // renova 1x por dia
  cookieCache: { enabled: true, maxAge: 60 * 5 },
},
advanced: {
  cookiePrefix: "bp",                // bp.session_token
  defaultCookieAttributes: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
  crossSubDomainCookies: { enabled: false },
},
trustedOrigins: ["https://seudominio.com", "http://localhost:5173"],
```

`sameSite: "lax"` e não `strict`: o front faz navegação e redirect após login. `secure: true`
só em produção; em `localhost` use `false`. Antes de fechar, confirme no DevTools o nome
exato do cookie que o front aceita — o front pode filtrar por nome.

### 11.6 Schema Drizzle (esboço)

O Better Auth gera as tabelas base com `npx @better-auth/cli generate`. Você acrescenta
os campos que o front exige.

```ts
// schema/auth.ts
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  name: text("name"),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),

  // campos do front
  uid: varchar("uid", { length: 7 }).notNull().unique(),   // 9QM4XN9
  phone: text("phone"),
  phoneNumberVerified: boolean("phone_number_verified").default(false),
  country: varchar("country", { length: 2 }),
  locale: varchar("locale", { length: 8 }).default("pt"),
  blocked: boolean("blocked").default(false),
  blockedStatus: text("blocked_status").default("NONE"),
  kycStatus: text("kyc_status").default("NOT_STARTED"),
  kycVerified: boolean("kyc_verified").default(false),
  principalVerified: boolean("principal_verified").default(false),
  currentLevel: integer("current_level").default(0),
  loginCount: integer("login_count").default(0),
  lastLoginAt: timestamp("last_login_at"),
  attributes: jsonb("attributes").default({}),               // preferredFiatExchangeCurrency...
  settings: jsonb("settings").default({}),                   // noOfLogin, lastSeenBonusOffer...
  deviceId: text("device_id"),
  fingerprintVisitorId: text("fingerprint_visitor_id"),
});
```

Tabelas que a lib cria sozinha: `session`, `account`, `verification`, `twoFactor`,
`rateLimit`. Não edite o nome das colunas delas.

`mfaStatus` (`DISABLED`, ...) não é coluna: derive de `twoFactorEnabled` + `twoFactor.enabled`.

### 11.7 Configuração e montagem

```ts
// auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor, captcha, jwt } from "better-auth/plugins";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: process.env.BETTER_AUTH_SECRET,        // 32+ bytes, e um array para rotação
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => { /* seu e-mail */ },
  },
  emailVerification: { sendVerificationEmail: async ({ user, url }) => { /* seu e-mail */ } },
  account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
  rateLimit: { enabled: true, storage: "database", window: 60, max: 20 },
  plugins: [
    jwt(),
    twoFactor({ issuer: "SeuSite" }),
    captcha({ provider: "recaptcha", secretKey: process.env.RECAPTCHA_SECRET }),
  ],
});
```

```ts
// app.ts  (Hono; Express é igual com expressToWebRequest)
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
```

O captcha do Better Auth lê o token do corpo ou do cabeçalho padrão do provedor. O front
manda em `x-captcha-token`. Se o plugin não aceitar esse nome, use um `hooks.before` que
copia `x-captcha-token` para o campo esperado, ou valide o reCAPTCHA você mesmo antes de
chamar `signInEmail` (15 linhas).

### 11.8 O que o front exige e o Better Auth não tem

1. **`userUid` de 7 caracteres.** Gere com alfabeto maiúsculo + dígito e trate colisão.
2. **Política de senha.** `/user/password/validate` e `/user/password/policy` são seus.
3. **Enums do front:** `responseStatus` (`SUCCESS`, `EMAIL_EXIST`, ...), `blockedStatus`,
   `RegistrationStatus`. O Better Auth devolve erro genérico; você traduz.
4. **Throttle configurável por `settings`:** `loginThrottleEnabled`, `maxLoginCount`,
   `loginRequestInterval`, `loginRequestCoolDown`. Leia de `settings` e monte `customRules`;
   ao mudar o setting, recrie a instância.
5. **Link de verificação em 3 segmentos.** O Better Auth usa `?token=`. Sua rota
   `GET /user/verify/{uid}/{code}/{link}` recebe, valida e redireciona.
6. **MFA com `OTP`, `EMAIL`, `SMS`.** O plugin cobre TOTP e OTP por e-mail; SMS é seu.
7. **`deviceId` e `fingerprint`** no login. Use `hooks.before` para gravar.

### 11.9 Custo

| Item | Linhas |
|---|---|
| Adaptadores `/rest/user/*` (23 rotas) | 250–400 |
| `UserInfo` + `LoginResponse` + enums de erro | 200–300 |
| Política de senha, `validate`, `policy` | 60–120 |
| E-mail: templates, link de verificação, reset | 100–200 |
| Backoffice de usuário (buscar, banir, resetar, ver sessões) | 200–400 |
| **Total** | **810–1.420** |

Contra 2.500–4.000 escritos à mão. A diferença não é só linha: é ter 2FA, captcha,
rate limit e rotação de sessão sem inventar.

### 11.10 Checklist

- [ ] `npm i better-auth` (1.7.x) e `npx @better-auth/cli generate`.
- [ ] Conexão com o pooler em **modo sessão** (`:5432`, `?sslmode=require`), não transação.
- [ ] `BETTER_AUTH_SECRET` com 32+ bytes, fora do repositório. Guarde o anterior num array ao rotacionar.
- [ ] `trustedOrigins` com o domínio do front e `localhost`.
- [ ] `RECAPTCHA_SECRET` no servidor; o site key fica no `settings`.
- [ ] Confirmar no DevTools o nome e o `path` do cookie que o front aceita.
- [ ] Testar: login, refresh após 401, logout, reset, verificação, 2FA, captcha errado.
- [ ] Rodar migrações com conexão direta ou sessão, nunca no `:6543`.
- [ ] Backup antes de qualquer migração em dados reais.

> Ressalva: o mapa acima vem do contrato do front (`API_INVENTORY.md`) e do tráfego
> real (`API_CONTRACT.md`), cruzado com a documentação da 1.7. Não rodei o Better Auth
> com este front. O primeiro teste deve ser o cookie de refresh.
