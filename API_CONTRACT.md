# Contrato real da API — Betpanda

Gerado automaticamente por `tools/gen_contract.mjs` a partir de `build/capture/log.ndjson`.
Todos os corpos abaixo são **respostas e pedidos reais**, capturados na sessão da conta de teste.

> **Segredos removidos.** Senhas, tokens, cookies e chaves aparecem como `<REDACTED>`.
> Por isso os corpos aqui servem para conferir formato de campo, não para reautenticar.

## Resumo

| Item | Valor |
|---|---|
| Registros no log | 807 |
| Registros de API usados | 169 |
| Registros de rastreio ignorados | 638 |
| Rotas distintas | 54 |
| Hosts | `betpanda1.io`, `eu.novacloud.one`, `flags.betpanda.io` |
| Entrada | `build\capture\log.ndjson` |
| Gerado em | 2026-12-14T05:39:00.420Z |

## Índice de rotas

| Método | Rota | Chamadas | Status |
|---|---|---|---|
| GET | `/cms/promo-pages` | 1 | 200 |
| GET | `/cms/sports-pages` | 1 | 200 |
| GET | `/rest/bonus/active` | 1 | 200 |
| GET | `/rest/bonus/info/sportsbook/USDT` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/BNB` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/DOGE` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/ETH` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/LTC` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/SAND` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/SHIB` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/SOL` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/TON` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/TRX` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/USDC` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/USDT` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/XRP` | 1 | 200 |
| GET | `/rest/bonus/next-rewards/uBTC` | 1 | 200 |
| GET | `/rest/bonus/next/DOGE` | 1 | 200 |
| GET | `/rest/bonus/next/LTC` | 1 | 200 |
| GET | `/rest/bonus/next/SAND` | 1 | 200 |
| GET | `/rest/bonus/next/SHIB` | 1 | 200 |
| GET | `/rest/bonus/next/TON` | 1 | 200 |
| GET | `/rest/bonus/next/TRX` | 1 | 200 |
| GET | `/rest/bonus/next/USDT` | 1 | 200 |
| GET | `/rest/bonus/offers` | 1 | 200 |
| GET | `/rest/casino/v2/studio-games` | 2 | 200 |
| GET | `/rest/payments/deposit/context/cryptochill/USDT/USDT` | 1 | 200 |
| GET | `/rest/payments/methods` | 2 | 200 |
| GET | `/rest/sportsbook/betby/launch/USDT/pt` | 1 | 200 |
| GET | `/rest/token/all` | 1 | 200 |
| GET | `/rest/user-game-reward/stream` | 1 | 200 |
| GET | `/rest/user/details` | 2 | 200 |
| GET | `/rest/user/level` | 3 | 200 |
| GET | `/rest/user/settings/lastSeenBonusOffer` | 1 | 200 |
| GET | `/rest/user/sso/list` | 1 | 200 |
| GET | `/rest/user/upcoming-cashbacks` | 2 | 200 |
| GET | `/rest/user/widget-authentication` | 1 | 200 |
| GET | `https://eu.novacloud.one/api/raffles/tickets/unseen` | 1 | 200 |
| GET | `https://eu.novacloud.one/api/v1/players/identity` | 1 | 200 |
| GET | `https://eu.novacloud.one/api/v1/races/active` | 2 | 200 |
| GET | `https://eu.novacloud.one/api/v1/spin-the-wheel/wheels` | 1 | 200 |
| GET | `https://eu.novacloud.one/api/v2/challenge-progress` | 1 | 200 |
| GET | `https://eu.novacloud.one/api/widgets/visibility` | 1 | 200 |
| GET | `https://flags.betpanda.io/internal/v1/evaluation/snapshot/namespace/default` | 8 | 200 |
| POST | `/rest/messages/list` | 1 | 200 |
| POST | `/rest/payments/list-projections` | 52 | 200 |
| POST | `/rest/payments/payment-dialog/cryptochill` | 1 | 200 |
| POST | `/rest/transaction/list` | 2 | 200 |
| POST | `/rest/user-game-reward/list` | 2 | 200 |
| POST | `/rest/user/account-balances-and-bonuses` | 16 | 200 |
| POST | `/rest/user/authenticate` | 1 | 200 |
| PUT | `/rest/user-game-reward/mark-all-as-read` | 1 | 200 |
| WEBSOCKET | `wss://eu.novacloud.one/ws` | 4 | connect |
| WS-MESSAGE | `wss://eu.novacloud.one/ws` | 31 | — |

## Detalhe por rota

### `GET /cms/promo-pages`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1219–1219 ms
- **Query real:** `populate=deep&filters[nameId][$eq]=promotions&locale=pt`
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (24.1 KB):

```json
{
  "data": [
    {
      "id": 1992,
      "attributes": {
        "name": "Cartão de Promoções - V2",
        "marketingChannelTracker": null,
        "campaignTracker": null,
        "referralTracker": null,
        "cssClassName": null,
        "nameId": "promotions",
        "createdAt": "2026-06-18T13:39:10.838Z",
        "updatedAt": "2026-12-07T12:11:27.554Z",
        "publishedAt": "2026-06-18T13:39:13.240Z",
        "locale": "pt",
        "dynamicContent": [
          {
            "id": 18168,
            "__component": "general.styled-text-list",
            "title": null,
            "cssClassName": "promotions-page",
            "name": null,
            "styledTexts": [
              {
                "id": 39617,
                "text": null,
                "richText": null,
                "cssClassName": null,
                "textLink": null,
                "hideLoggedIn": null,
                "hideLoggedOut": null,
                "showSideMenu": null,
                "horizontalScrollingText": null,
                "html": "<!-- Promotions page - v2.4 (2026-07-01) -->\n<style>\n  /* ============================================================\n     PROMOTIONS - scoped under .wc-wrap (same convention as WC26)\n     ============================================================ */\n  body .wc-wrap { padding: 0; }\n\n  .promotions-page>.container {\n      width: calc(100% - 50px);\n      max-width: 1200px !important;\n  }\n  .wc26-wrap > .container { max-width: 1300px !important; width: 100%; }\n\n  .wc-wrap {\n    position: relative;\n    width: 100%;\n    max-width: 1300px;\n    margin: 0 auto;\n    padding: clamp(16px, 2vw, 28px);\n    font-family: \"Aeonik\", \"Helvetica Neue\", Arial, sans-serif;\n    color: #f5f7f8;\n    background: #081521;\n    border-radius: 8px;\n    box-sizing: border-box;\n    overflow-x: hidden;\n    -webkit-font-smoothing: antialiased;\n  }\n  .wc-wrap *, .wc-wrap *::before, .wc-wrap *::after { box-sizing: border-box; }\n  .wc-wrap img { display: block; max-width: 100%; }\n\n  /* ---------- Header ---------- */\n  .wc-wrap .promo-head {\n    text-align: center;\n    padding: clamp(24px, 4vw, 56px) 16px clamp(20px, 3vw, 32px);\n  }\n  .wc-wrap .promo-title {\n    margin: 0 0 16px;\n    font-family: \"Aeonik-Black\", sans-serif;\n    font-weight: 900;\n    font-size: clamp(34px, 6vw, 60px);\n    line-height: 1;\n    letter-spacing: 0.5px;\n    text-transform: uppercase;\n    color: #f5f7f8;\n    font-size: clamp(28px, 11vw, 54px);\n  }\n  .wc-wrap .promo-sub {\n    margin: 0 auto;\n    max-width: 620px;\n    font-size: clamp(14px, 1.4vw, 16px);\n    line-height: 1.45;\n    color: #f5f7f8;\n  }\n\n  /* ---------- Filter pill (CSS-only - radio inputs drive everything) ---------- */\n  .wc-wrap .pf-radio {\n    position: absolute;\n    width: 1px;\n    height: 1px;\n    opacity: 0;\n    pointer-events: none;\n  }\n  .wc-wrap .promo-filter-wrap { text-align: center; }\n  .wc-wrap .promo-filter {\n    display: inline-flex;\n    padding: 4px;\n    border: 1px solid #213344;\n    border-radius: 8px;\n    background: #0b1926;\n  }\n  .wc-wrap .pf-tab {\n    margin-bottom: 0;\n    cursor: pointer;\n    user-select: none;\n    padding: 9px clamp(16px, 2vw, 26px);\n    border: 1px solid transparent;\n    border-radius: 6px;\n    font-family: \"Aeonik-Bold\", sans-serif;\n    font-weight: 700;\n    font-size: 11px;\n    letter-spacing: 1px;\n    text-transform: uppercase;\n    color: rgba(255,255,255,.5);\n    white-space: nowrap;\n    transition: color .2s ease;\n  }\n  .wc-wrap .pf-tab:hover { color: rgba(255,255,255,.78); }\n\n  /* Active tab = its radio is checked (shared props) */\n  .wc-wrap #pf-all:checked        ~ .promo-filter-wrap label[for=\"pf-all\"],\n  .wc-wrap #pf-casino:checked     ~ .promo-filter-wrap label[for=\"pf-casino\"],\n  .wc-wrap #pf-sportsbook:checked ~ .promo-filter-wrap label[for=\"pf-sportsbook\"] {\n    box-shadow: inset 0 1px 0 rgba(255,255,255,.05);\n  }\n  /* All - grey gradient */\n  .wc-wrap #pf-all:checked ~ .promo-filter-wrap label[for=\"pf-all\"] {\n    color: #f5f7f8;\n    background: linear-gradient(85deg, #0b1926 0%, #1c344a 100%);\n    border-color: #2a4257;\n  }\n  /* Casino - green gradient */\n  .wc-wrap #pf-casino:checked ~ .promo-filter-wrap label[for=\"pf-casino\"] {\n    color: #07111b;\n    background: linear-gradient(180deg, #1FE88A, #1ac173);\n    border-color: #1ac173;\n  }\n  /* Sportsbook - blue gradient */\n  .wc-wrap #pf-sportsbook:checked ~ .promo-filter-wrap label[for=\"pf-sportsbook\"] {\n    color: #07111b;\n    background: linear-gradient(180deg, #00d1ff, #0d9ef0);\n    border-color: #0d9ef0;\n  }\n  /* Keyboard focus ring on the focused tab */\n  .wc-wrap #pf-all:focus-visible        ~ .promo-filter-wrap label[for=\"pf-all\"],\n  .wc-wrap #pf-casino:focus-visible     ~ .promo-filter-wrap label[for=\"pf-casino\"],\n  .wc-wrap #pf-sportsbook:focus-visible ~ .promo-filter-wrap label[for=\"pf-sportsbook\"] {\n    outline: 2px solid #00d1ff;\n    outline-offset: 2px;\n  }\n\n  /* ---------- Grid ---------- */\n  .wc-wrap .promo-grid {\n    display: grid;\n    grid-template-columns: repeat(3, 1fr);\n    gap: clamp(16px, 1.8vw, 24px);\n    margin-top: clamp(28px, 3.4vw, 44px);\n  }\n\n  /* ---------- Card ---------- */\n  .wc-wrap .promo-card {\n    display: flex;\n    flex-direction: column;\n    border: 1px solid #213344;\n    border-radius: 6px;\n    background: #0b1926;\n    overflow: hidden;\n  }\n  .wc-wrap .pc-media {\n    position: relative;\n    aspect-ratio: 360 / 129;\n    overflow: hidden;\n    background: #0a141f;\n  }\n  .wc-wrap .pc-media img {\n    width: 100%;\n    height: 100%;\n    object-fit: cover;\n  }\n  .wc-wrap .pc-badge {\n    position: absolute;\n    top: 10px;\n    left: 10px;\n    padding: 4px 12px;\n    border-radius: 5px;\n    font-family: \"Aeonik-Bold\", sans-serif;\n    font-weight: 700;\n    font-size: 9px;\n    letter-spacing: 1px;\n    line-height: 1;\n    text-transform: uppercase;\n    color: #07111b;\n  }\n  .wc-wrap .pc-badge.casino     { background: linear-gradient(180deg, #1FE88A, #1ac173); }\n  .wc-wrap .pc-badge.sportsbook { background: linear-gradient(180deg, #00d1ff, #0d9ef0); }\n\n  /* Featured: shiny silver badge with a pulsing ring */\n  .wc-wrap .pc-badge.featured {\n    background: linear-gradient(160deg, #F4F8FB 0%, #CAD6E0 30%, #9DAEBD 55%, #C3D0DB 78%, #E8EEF3 100%);\n    --ring: rgba(214,226,236,.6);\n    animation: badge-pulse 2s ease-out infinite;\n  }\n  @keyframes badge-pulse {\n    0%   { box-shadow: 0 0 0 0 var(--ring); }\n    70%  { box-shadow: 0 0 0 12px rgba(0,0,0,0); }\n    100% { box-shadow: 0 0 0 0 rgba(0,0,0,0); }\n  }\n  @media (prefers-reduced-motion: reduce) {\n    .wc-wrap .pc-badge.featured { animation: none; }\n  }\n\n  .wc-wrap .pc-body {\n    display: flex;\n    flex-direction: column;\n    flex: 1;\n    padding: clamp(14px, 1.4vw, 18px);\n  }\n  .wc-wrap .pc-title {\n    margin: 0 0 10px;\n    font-family: \"Aeonik-Bold\", sans-serif;\n    font-weight: 700;\n    font-size: clamp(16px, 1.5vw, 18px);\n    line-height: 1.15;\n    letter-spacing: .3px;\n    text-transform: uppercase;\n    color: #f5f7f8;\n  }\n  .wc-wrap .pc-desc {\n    font-family: \"Inter\", sans-serif;\n    margin: 0 0 18px;\n    flex: 1;\n    font-size: 13px;\n    line-height: 1.3;\n    color: #96abc1;\n  }\n  .wc-wrap .pc-btn {\n    position: relative;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    padding: 12px 24px;\n    border-radius: 4px;\n    background: linear-gradient(180deg, #1FE88A, #1ac173);\n    font-family: \"Aeonik-Bold\", sans-serif;\n    font-weight: 700;\n    font-size: 14px;\n    color: #081521;\n    text-decoration: none;\n    overflow: hidden;\n    transition: filter .18s ease;\n  }\n  .wc-wrap .pc-btn:hover { filter: brightness(1.1); }\n\n  /* ---------- Filtering (CSS-only) ---------- */\n  .wc-wrap #pf-casino:checked     ~ .promo-grid .promo-card:not([data-tag=\"casino\"]):not([data-tag=\"featured\"]),\n  .wc-wrap #pf-sportsbook:checked ~ .promo-grid .promo-card:not([data-tag=\"sportsbook\"]):not([data-tag=\"featured\"]) {\n    display: none;\n  }\n  .wc-wrap .promo-empty {\n    display: none;\n    grid-column: 1 / -1;\n    text-align: center;\n    padding: 48px 16px;\n    color: #96abc1;\n    font-size: 15px;\n  }\n  /* Show the empty message only if the chosen category has no cards at all */\n  .wc-wrap:has(#pf-casino:checked):not(:has(.promo-card[data-tag=\"casino\"])) .promo-empty,\n  .wc-wrap:has(#pf-sportsbook:checked):not(:has(.promo-card[data-tag=\"sportsbook\"])) .promo-empty {\n    display: block;\n  }\n\n  /* ---------- Responsive ---------- */\n  /* Tablet - 2 per row */\n  @media (max-width: 900px) {\n    .wc-wrap .promo-grid { grid-template-columns: repeat(2, 1fr); }\n  }\n  /* Mobile - 1 per row + tighter spacing */\n  @media (max-width: 600px) {\n    .wc-wrap { padding: 12px; }\n    .wc-wrap .promo-head { padding: 24px 4px 18px; }\n    .wc-wrap .promo-grid {\n      grid-template-columns: 1fr;\n      gap: 14px;\n      margin-top: 22px;\n    }\n    .wc-wrap .promo-filter { width: 100%; }\n    .wc-wrap .pf-tab { flex: 1; padding: 9px 8px; font-size: 10px; }\n  }\n</style>\n\n<div class=\"wc-wrap\">\n  <header class=\"promo-head\">\n    <h1 class=\"promo-title\">Promoções</h1>\n    <p class=\"promo-sub\">\n      Todos os seus bônus de cassino e ofertas de apostas esportivas em um só lugar. Filtre por cassino ou apostas esportivas e encontre a oferta que combina com o seu jeito de jogar!\n    </p>\n  </header>\n\n  <!-- CSS-only filter: hidden radios + labels. The :checked state drives the grid below. -->\n  <input class=\"pf-radio\" type=\"radio\" name=\"promo-filter\" id=\"pf-all\" checked>\n  <input class=\"pf-radio\" type=\"radio\" name=\"promo-filter\" id=\"pf-casino\">\n  <input class=\"pf-radio\" type=\"radio\" name=\"promo-filter\" id=\"pf-sportsbook\">\n\n  <div class=\"promo-filter-wrap\">\n    <div class=\"promo-filter\" role=\"radiogroup\" aria-label=\"Filtrar promoções por categoria\">\n      <label class=\"pf-tab\" for=\"pf-all\">Todas</label>\n      <label class=\"pf-tab\" for=\"pf-casino\">Cassino</label>\n      <label class=\"pf-tab\" for=\"pf-sportsbook\">Apostas esportivas</label>\n    </div>\n  </div>\n\n  <div class=\"promo-grid\" id=\"promo-grid\">\n\n    <!-- 1st card: Welcome Bonus (row 1, col 1) -->\n    <article class=\"promo-card\" data-tag=\"casino\">\n      <div class=\"pc-media\">\n        <img src=\"https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/promo_1_3a2e8e680f.jpg\" alt=\"\" loading=\"lazy\">\n        <span class=\"pc-badge casino\">Cassino</span>\n      </div>\n      <div class=\"pc-body\">\n        <h3 class=\"pc-title\">Bônus de boas-vindas</h3>\n        <p class=\"pc-desc\">Ganhe até 1 BTC nos seus primeiros depósitos. Faça um depósito, cumpra o requisito de apostas de 40x e o bônus é seu.</p>\n        <a class=\"pc-btn\" href=\"/pt/promo/welcome-bonus\">Saiba mais</a>\n      </div>\n    </article>\n\n    <article class=\"promo-card\" data-tag=\"casino\">\n      <div class=\"pc-media\">\n        <img src=\"https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/weekly_cashback_betpanda_Promocards_73ac16c713.jpg\" alt=\"\" loading=\"lazy\">\n        <span class=\"pc-badge casino\">Cassino</span>\n      </div>\n      <div class=\"pc-body\">\n        <h3 class=\"pc-title\">Cashback semanal</h3>\n        <p class=\"pc-desc\">Receba de volta 10% das suas perdas líquidas toda semana, com garantia. Seu cashback cai toda quarta-feira, sem precisar se inscrever.</p>\n        <a class=\"pc-btn\" href=\"/pt/promo/cashback\">Saiba mais</a>\n      </div>\n    </article>\n\n    <article class=\"promo-card\" data-tag=\"casino\">\n      <div class=\"pc-media\">\n        <img src=\"https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/live_casino_cashback_boost_betpanda_Promocards_477f0ab1cc.jpg\" alt=\"\" loading=\"lazy\">\n        <span class=\"pc-badge cas
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `data` | array |
| `data[]` | object |
| `data[].attributes` | object |
| `data[].attributes.campaignTracker` | null |
| `data[].attributes.createdAt` | string |
| `data[].attributes.cssClassName` | null |
| `data[].attributes.dynamicContent` | array |
| `data[].attributes.locale` | string |
| `data[].attributes.localizations` | object |
| `data[].attributes.marketingChannelTracker` | null |
| `data[].attributes.name` | string |
| `data[].attributes.nameId` | string |
| `data[].attributes.publishedAt` | string |
| `data[].attributes.referralTracker` | null |
| `data[].attributes.seo` | null |
| `data[].attributes.updatedAt` | string |
| `data[].id` | number |
| `meta` | object |
| `meta.pagination` | object |
| `meta.pagination.page` | number |
| `meta.pagination.pageCount` | number |
| `meta.pagination.pageSize` | number |
| `meta.pagination.total` | number |

</details>

### `GET /cms/sports-pages`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 584–584 ms
- **Query real:** `populate=deep&locale=pt`
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (82 B):

```json
{
  "data": [],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 0,
      "total": 0
    }
  }
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `data` | array |
| `meta` | object |
| `meta.pagination` | object |
| `meta.pagination.page` | number |
| `meta.pagination.pageCount` | number |
| `meta.pagination.pageSize` | number |
| `meta.pagination.total` | number |

</details>

### `GET /rest/bonus/active`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 801–801 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/info/sportsbook/USDT`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 508–508 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (51 B):

```json
{
  "activeBonus": false,
  "activeSportsbookBonus": false
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `activeBonus` | boolean |
| `activeSportsbookBonus` | boolean |

</details>

### `GET /rest/bonus/next-rewards/BNB`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 502–502 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/DOGE`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 503–503 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/ETH`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 501–501 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/LTC`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 502–502 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/SAND`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 505–505 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/SHIB`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 502–502 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/SOL`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 507–507 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/TON`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 995–995 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/TRX`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1000–1000 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/USDC`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1006–1006 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/USDT`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 995–995 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/XRP`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 998–998 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next-rewards/uBTC`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1003–1003 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/bonus/next/DOGE`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1088–1088 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (6.7 KB):

```json
[
  {
    "bonusConfig": {
      "id": 167,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708629851759,
      "validToDate": 1866482651759,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 106,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 200,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 14,
          "language": "es",
          "name": "Bono de Registro",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 15,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 202,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 199,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 201,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 156,
        "name": "100% x40 on DOGE",
        "currencyCode": "DOGE",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 435434,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 524.41,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 5,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              },
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              },
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              },
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/LTC`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1104–1104 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (6.7 KB):

```json
[
  {
    "bonusConfig": {
      "id": 163,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708628897989,
      "validToDate": 1866481697989,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 183,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 185,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 186,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 23,
          "language": "es",
          "name": "Bono de Registro",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 184,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 22,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 102,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 152,
        "name": "100% x40 on LTC",
        "currencyCode": "LTC",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 956,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 1.06,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 0.011,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              },
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/SAND`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1090–1090 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (6.7 KB):

```json
[
  {
    "bonusConfig": {
      "id": 168,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708629929172,
      "validToDate": 1866482729172,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 205,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 206,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 203,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 6,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 107,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 7,
          "language": "es",
          "name": "BONO DE REGISTRO",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 204,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 157,
        "name": "100% x40 on SAND",
        "currencyCode": "SAND",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 387724,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 778.97,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 4.5,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              },
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/SHIB`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1085–1085 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (7.1 KB):

```json
[
  {
    "bonusConfig": {
      "id": 169,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708629973824,
      "validToDate": 1866482773824,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 208,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 109,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大$90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大$90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 108,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 210,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 207,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 209,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 5,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 2,
          "language": "es",
          "name": "BONO DE REGISTRO",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 158,
        "name": "100% x40 on SHIB",
        "currencyCode": "SHIB",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 8612440191,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 9328358.21,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 105263,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              },
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/TON`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1114–1114 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (9.6 KB):

```json
[
  {
    "bonusConfig": {
      "id": 213,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1716986887611,
      "validToDate": 1874753287611,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 166,
          "language": "nl",
          "name": "Welkomstbonus",
          "summary": "De welkomstbonus biedt 100 % tot €90.000 of het equivalent in andere valuta. Met deze aanbieding moet je eerst 40x inzetten, en de bonus wordt in contanten uitbetaald zodra je aan de voorwaarden voldoet.",
          "description": "De welkomstbonus biedt 100 % tot €90.000 of het equivalent in andere valuta. Met deze aanbieding moet je eerst 40x inzetten, en de bonus wordt in contanten uitbetaald zodra je aan de voorwaarden voldoet.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 164,
          "language": "zh",
          "name": "欢迎奖金",
          "summary": "欢迎奖金提供100%最高可达90,000欧元或其他货币等值。通过此优惠，您需要先完成40倍投注要求，满足条件后奖金将以现金形式发放。",
          "description": "欢迎奖金提供100%最高可达90,000欧元或其他货币等值。通过此优惠，您需要先完成40倍投注要求，满足条件后奖金将以现金形式发放。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 170,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 159,
          "language": "el",
          "name": "Μπόνους καλωσορίσματος",
          "summary": "Το μπόνους καλωσορίσματος προσφέρει 100% έως 90.000 € ή το ισοδύναμο σε άλλα νομίσματα. Με αυτήν την προσφορά, θα πρέπει πρώτα να στοιχηματίσετε 40 φορές, και το μπόνους θα καταβληθεί σε μετρητά μόλις πληροίτε τις απαιτήσεις.",
          "description": "Το μπόνους καλωσορίσματος προσφέρει 100% έως 90.000 € ή το ισοδύναμο σε άλλα νομίσματα. Με αυτήν την προσφορά, θα πρέπει πρώτα να στοιχηματίσετε 40 φορές, και το μπόνους θα καταβληθεί σε μετρητά μόλις πληροίτε τις απαιτήσεις.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 154,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 158,
          "language": "cs",
          "name": "Vstupní bonus",
          "summary": "Vstupní bonus nabízí 100 % až do 90.000 € nebo ekvivalent v jiné měně. U této nabídky je nejprve nutné vsadit 40×, a bonus bude vyplacen v hotovosti po splnění podmínek.",
          "description": "Vstupní bonus nabízí 100 % až do 90.000 € nebo ekvivalent v jiné měně. U této nabídky je nejprve nutné vsadit 40×, a bonus bude vyplacen v hotovosti po splnění podmínek.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 153,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 162,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Bei diesem Angebot müssen Sie zunächst das 40-Fache umsetzen, und der Bonus wird in bar ausgezahlt, sobald Sie die Bedingungen erfüllen.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Bei diesem Angebot müssen Sie zunächst das 40-Fache umsetzen, und der Bonus wird in bar ausgezahlt, sobald Sie die Bedingungen erfüllen.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 160,
          "language": "tr",
          "name": "Hoşgeldin Bonusu",
          "summary": "Hoşgeldin bonusu, %100 oranında 90.000 €’ya kadar veya diğer para birimlerindeki eşdeğeri sunar. Bu teklif ile önce 40x çevrim yapmanız gerekir ve şartları karşıladığınızda bonus nakit olarak ödenir.",
          "description": "Hoşgeldin bonusu, %100 oranında 90.000 €’ya kadar veya diğer para birimlerindeki eşdeğeri sunar. Bu teklif ile önce 40x çevrim yapmanız gerekir ve şartları karşıladığınızda bonus nakit olarak ödenir.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 161,
          "language": "fr",
          "name": "Bonus de bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Avec cette offre, vous devrez miser 40x au préalable, et le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Avec cette offre, vous devrez miser 40x au préalable, et le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 163,
          "language": "it",
          "name": "Bonus di benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a 90.000 € o l’equivalente in altre valute. Con questa offerta, dovrai scommettere 40 volte l’importo prima, e il bonus sarà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a 90.000 € o l’equivalente in altre valute. Con questa offerta, dovrai scommettere 40 volte l’importo prima, e il bonus sarà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 165,
          "language": "ko",
          "name": "웰컴 보너스",
          "summary": "웰컴 보너스는 최대 €90,000 또는 다른 통화의 동일 금액까지 100%를 제공합니다. 이 혜택을 받으려면 먼저 40배를 베팅해야 하며, 조건을 충족하면 보너스가 현금으로 지급됩니다.",
          "description": "웰컴 보너스는 최대 €90,000 또는 다른 통화의 동일 금액까지 100%를 제공합니다. 이 혜택을 받으려면 먼저 40배를 베팅해야 하며, 조건을 충족하면 보너스가 현금으로 지급됩니다.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 152,
          "language": "es",
          "name": "BONO DE REGISTRO",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 190,
        "name": "100% x40 on TON",
        "currencyCode": "TON",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 38462,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 32.68,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 0.43,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              },
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/TRX`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1101–1101 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (6.7 KB):

```json
[
  {
    "bonusConfig": {
      "id": 165,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708629218973,
      "validToDate": 1866482018973,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 104,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 191,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "description": "Le bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Pour cette offre, vous devrez miser 40 fois le montant du bonus. Le bonus sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 192,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Per questa offerta è necessario soddisfare un requisito di scommessa pari a 40x. Il bonus verrà pagato in contanti una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 18,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 193,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus 40-fach umsetzen. Der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 19,
          "language": "es",
          "name": "Bono de Registro",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 194,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. Для получения бонуса необходимо выполнить отыгрыш x40. Бонус будет выплачен наличными после выполнения всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 154,
        "name": "100% x40 on TRX",
        "currencyCode": "TRX",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 313118,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 171.64,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 3.7,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              },
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/next/USDT`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1307–1307 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (7.4 KB):

```json
[
  {
    "bonusConfig": {
      "id": 160,
      "status": "ENABLED",
      "type": "BOUNTY",
      "validFromDate": 1708628604909,
      "validToDate": 1866481404909,
      "expiresAfterDays": 7,
      "name": "Welcome Bonus ",
      "summary": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "description": "The welcome bonus offers 100% up to €90,000 or its equivalent in other currencies. With this offer, you’ll need to wager 40x first, and the bonus will be paid out in cash once you meet the requirements.\n",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg",
      "translations": [
        {
          "id": 4,
          "language": "ko",
          "name": "웰컴 보너스(바운티)",
          "summary": "최대 95,000 USDT까지 100% 보너스를 받으실 수 있습니다. 보너스를 받으려면 최초 입금액 + 보너스 금액의 40배에 해당하는 금액을 꾸준히 입금하고 베팅하여 매출 요건을 충족해야 합니다. 최대 7일 동안 매출 요건을 충족하면 최초 입금액과 동일한 현금 보상이 지급됩니다. 베팅 라운드당 최대 매출은 $50입니다.",
          "description": "최대 95,000 USDT까지 100% 보너스를 받으실 수 있습니다. 보너스를 받으려면 최초 입금액 + 보너스 금액의 40배에 해당하는 금액을 꾸준히 입금하고 베팅하여 매출 요건을 충족해야 합니다. 최대 7일 동안 매출 요건을 충족하면 최초 입금액과 동일한 현금 보상이 지급됩니다. 베팅 라운드당 최대 매출은 $50입니다.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 99,
          "language": "ja",
          "name": "ウェルカムボーナス",
          "summary": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "description": "ウェルカムオファーは初回入金額の100％最大€90,000まで （又はその他ご利用通貨の相当額）です。40倍の賭け条件を達成するとボーナスはキャッシュマネーとして付与されます。",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 29,
          "language": "es",
          "name": "Bono de Registro",
          "summary": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "description": "El bono de bienvenida ofrece un 100% hasta €90.000 o su equivalente en otras monedas. Con esta oferta, deberás apostar 40 veces primero, y el bono se pagará en efectivo una vez que cumplas los requisitos.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 310,
          "language": "de",
          "name": "Willkommensbonus",
          "summary": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus zunächst 40-fach umsetzen, und der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "description": "Der Willkommensbonus bietet 100 % bis zu 90.000 € oder den entsprechenden Betrag in anderen Währungen. Für dieses Angebot müssen Sie den Bonus zunächst 40-fach umsetzen, und der Bonus wird in bar ausgezahlt, sobald die Anforderungen erfüllt sind.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 309,
          "language": "fr",
          "name": "Bonus de Bienvenue",
          "summary": "Bonus de Bienvenue\nLe bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Avec cette offre, vous devrez miser 40 fois le montant du bonus, et celui-ci sera versé en espèces une fois les conditions remplies.",
          "description": "Bonus de Bienvenue\nLe bonus de bienvenue offre 100 % jusqu’à 90 000 € ou l’équivalent dans d’autres devises. Avec cette offre, vous devrez miser 40 fois le montant du bonus, et celui-ci sera versé en espèces une fois les conditions remplies.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 307,
          "language": "it",
          "name": "Bonus di Benvenuto",
          "summary": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Con questa offerta, è necessario soddisfare un requisito di scommessa pari a 40x, e il bonus verrà pagato in denaro reale una volta soddisfatti i requisiti.",
          "description": "Il bonus di benvenuto offre il 100% fino a €90.000 o l’equivalente in altre valute. Con questa offerta, è necessario soddisfare un requisito di scommessa pari a 40x, e il bonus verrà pagato in denaro reale una volta soddisfatti i requisiti.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 308,
          "language": "ru",
          "name": "Приветственный бонус",
          "summary": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. В рамках этого предложения необходимо выполнить отыгрыш x40, после чего бонус будет выплачен реальными деньгами при выполнении всех требований.",
          "description": "Приветственный бонус предлагает 100% до 90 000 € или эквивалент в других валютах. В рамках этого предложения необходимо выполнить отыгрыш x40, после чего бонус будет выплачен реальными деньгами при выполнении всех требований.",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        },
        {
          "id": 28,
          "language": "pt",
          "name": "Bônus de inscrição",
          "summary": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "description": "O bônus de boas-vindas oferece 100% até €90.000 ou o equivalente em outras moedas. Com esta oferta, você precisa apostar 40x primeiro, e o valor será pago em dinheiro após cumprir os requisitos.\n",
          "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/Welcome_Offer_365x361_c5f63f34cf.jpg"
        }
      ],
      "monetaryConfig": {
        "id": 149,
        "name": "100% x40 on USDT",
        "currencyCode": "USDT",
        "turnoverRequirementFactor": 40,
        "maxInputAmount": 106000,
        "minInputAmount": 0,
        "awardType": "COMPLETED",
        "awardAmountFraction": 1,
        "maxWagerAmount": 58.47,
        "bonusPaymentType": "DIRECT",
        "bustThreshold": 1,
        "removed": false,
        "inputAmountAsBonusMoney": false
      },
      "turnoverContributions": {
        "id": 5,
        "name": "Bounty Bonus Contribution (Slots 100%, Live 20%, Arcade and Sports 1%)",
        "contributions": [
          {
            "id": 9,
            "product": "CASINO",
            "includeCasinoTags": "",
            "excludeCasinoTags": "bounty_excluded,bingo,arcade,video_poker,virtual_sports,provably_fair,bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 1,
            "description": "100% Contribution",
            "translations": [
              {
                "id": 8,
                "language": "ja",
                "description": "100%貢献"
              },
              {
                "id": 10,
                "language": "es",
                "description": "Contribución 100%"
              },
              {
                "id": 9,
                "language": "pt",
                "description": "Contribuição 100%"
              }
            ]
          },
          {
            "id": 10,
            "product": "CASINO",
            "includeCasinoTags": "live_casino,table_games",
            "excludeCasinoTags": "bingo,arcade,video_poker,virtual_sports,provably_fair,baccarat,slots,Bonus Excluded,",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.2,
            "description": "20% Contribution",
            "translations": [
              {
                "id": 11,
                "language": "ja",
                "description": "20%貢献"
              },
              {
                "id": 13,
                "language": "es",
                "description": "Contribución 20%"
              },
              {
                "id": 12,
                "language": "pt",
                "description": "Contribuição 20%"
              }
            ]
          },
          {
            "id": 11,
            "product": "CASINO",
            "includeCasinoTags": "bounty_excluded,provably_fair,bingo,arcade,video_poker,virtual_sports",
            "excludeCasinoTags": "bonus_20,baccarat,live_casino,table_games",
            "liveBetting": false,
            "preMatchBetting": false,
            "contributionFactor": 0.01,
            "description": "1% Contribution",
            "translations": []
          },
          {
            "id": 15,
            "product": "SPORTSBOOK",
            "includeCasinoTags": "",
            "excludeCasinoTags": "",
            "minOdds": 0.01,
            "maxOdds": 500,
            "liveBetting": true,
            "preMatchBetting": true,
            "contributionFactor": 0.01,
            "description": "1% Contribution on Sports",
            "translations": []
          }
        ]
      },
      "trigger": {
        "id": 1,
        "name": "First Deposit",
        "event": "deposit",
        "triggerType": "ABSOLUTE_COUNT",
        "count": 1,
        "expiresAfterDays": 7
      },
      "hasOfferedBonus": true,
      "blockUponOtherClaims": false
    },
    "award": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].award` | boolean |
| `[].bonusConfig` | object |
| `[].bonusConfig.blockUponOtherClaims` | boolean |
| `[].bonusConfig.description` | string |
| `[].bonusConfig.expiresAfterDays` | number |
| `[].bonusConfig.hasOfferedBonus` | boolean |
| `[].bonusConfig.id` | number |
| `[].bonusConfig.imageUrl` | string |
| `[].bonusConfig.monetaryConfig` | object |
| `[].bonusConfig.monetaryConfig.awardAmountFraction` | number |
| `[].bonusConfig.monetaryConfig.awardType` | string |
| `[].bonusConfig.monetaryConfig.bonusPaymentType` | string |
| `[].bonusConfig.monetaryConfig.bustThreshold` | number |
| `[].bonusConfig.monetaryConfig.currencyCode` | string |
| `[].bonusConfig.monetaryConfig.id` | number |
| `[].bonusConfig.monetaryConfig.inputAmountAsBonusMoney` | boolean |
| `[].bonusConfig.monetaryConfig.maxInputAmount` | number |
| `[].bonusConfig.monetaryConfig.maxWagerAmount` | number |
| `[].bonusConfig.monetaryConfig.minInputAmount` | number |
| `[].bonusConfig.monetaryConfig.name` | string |
| `[].bonusConfig.monetaryConfig.removed` | boolean |
| `[].bonusConfig.monetaryConfig.turnoverRequirementFactor` | number |
| `[].bonusConfig.name` | string |
| `[].bonusConfig.status` | string |
| `[].bonusConfig.summary` | string |
| `[].bonusConfig.translations` | array |
| `[].bonusConfig.translations[]` | object |
| `[].bonusConfig.trigger` | object |
| `[].bonusConfig.trigger.count` | number |
| `[].bonusConfig.trigger.event` | string |
| `[].bonusConfig.trigger.expiresAfterDays` | number |
| `[].bonusConfig.trigger.id` | number |
| `[].bonusConfig.trigger.name` | string |
| `[].bonusConfig.trigger.triggerType` | string |
| `[].bonusConfig.turnoverContributions` | object |
| `[].bonusConfig.turnoverContributions.contributions` | array |
| `[].bonusConfig.turnoverContributions.id` | number |
| `[].bonusConfig.turnoverContributions.name` | string |
| `[].bonusConfig.type` | string |
| `[].bonusConfig.validFromDate` | number |
| `[].bonusConfig.validToDate` | number |

</details>

### `GET /rest/bonus/offers`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 814–814 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/casino/v2/studio-games`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 587–895 ms
- **Query real:** `name=Betpanda`
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (10.9 KB):

```json
{
  "studios": [
    {
      "id": 220,
      "name": "Betpanda",
      "blockedCountries": "",
      "allowedCountries": "",
      "blockedCurrencies": "",
      "icon": "betpanda",
      "popular": true
    }
  ],
  "games": [
    {
      "id": 37028,
      "name": "Loop",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "loop",
      "mobileExternalId": "loop",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/loop.jpg",
      "gameType": "OTHER",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1776132965000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 37476,
      "name": "Tower",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "tower",
      "mobileExternalId": "tower",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/tower.jpg",
      "gameType": "OTHER",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1777258225000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 39440,
      "name": "Poker",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "poker",
      "mobileExternalId": "poker",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/poker.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1781143621000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 23992,
      "name": "Mines",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "mines",
      "mobileExternalId": "mines",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_mines_landscape_fade_6a3ab9013c.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1739962624000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 23993,
      "name": "Limbo",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "limbo",
      "mobileExternalId": "limbo",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_limbo_landscape_fade_1228c9f01b.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1739962624000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 23994,
      "name": "Dice",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "dice",
      "mobileExternalId": "dice",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_dice_landscape_fade_18c0ad901e.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1739962624000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 23995,
      "name": "Plinko",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "plinko",
      "mobileExternalId": "plinko",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_plinko_landscape_fade_5f439fd371.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1739962624000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 23996,
      "name": "Keno",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "keno",
      "mobileExternalId": "keno",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_keno_landscape_fade_ac20773ec2.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1739962624000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 25161,
      "name": "Wheel",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "wheel",
      "mobileExternalId": "wheel",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_wheel_landscape_fade_e4434d6b62.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1744623796000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 42163,
      "name": "Baccarat",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "baccarat",
      "mobileExternalId": "baccarat",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/baccarat.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1787621307000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 42165,
      "name": "Twister",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "twister",
      "mobileExternalId": "twister",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/twister.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1787621307000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 26060,
      "name": "Hilo",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "hilo",
      "mobileExternalId": "hilo",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_hilo_landscape_fade_3a8de9b078.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1747893428000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 42535,
      "name": "JackpotRoulette",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "jackpotroulette",
      "mobileExternalId": "jackpotroulette",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/jackpotroulette.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1767766654000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 26456,
      "name": "Coinflip",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "coinflip",
      "mobileExternalId": "coinflip",
      "display": "EMBEDDED",
      "imageUrl": "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/betpandaoriginals_coinflip_landscape_fade_e521ffae65.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1749095948000,
      "gameTags": [
        64,
        20,
        4,
        62
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 42959,
      "name": "Blackjack Multihand",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "blackjack-multihand",
      "mobileExternalId": "blackjack-multihand",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/blackjack-multihand.jpg",
      "gameType": "ARCADE_GAMES",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1787621307000,
      "gameTags": [
        64,
        20,
        4,
        62,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative",
        "originals"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 44502,
      "name": "Aviation",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "aviation",
      "mobileExternalId": "aviation",
      "display": "EMBEDDED",
      "imageUrl": "https://d1835mas0gwu6p.cloudfront.net/assets/themes/betpanda/thumbs/aviation.jpg",
      "gameType": "OTHER",
      "aspectRatio": "R_16_9",
      "studioId": 220,
      "releaseDate": 1793867849000,
      "gameTags": [
        4,
        14
      ],
      "backgroundImageUrl": "",
      "imageVariants": [
        "alternative"
      ],
      "allowedCountries": "",
      "blockedCountries": ""
    },
    {
      "id": 44503,
      "name": "Titanforged",
      "mobile": false,
      "desktop": false,
      "playForFun": false,
      "externalId": "titanforged",
      "mobileExternalId": "titanforged",
      "display": "EMBEDDED",
      "imageUrl": "https://cdn.betpanda.cloud/cdn-cgi/image/format=webp,width=240,quality=75,fit=contain,sharpen=1/games/betpandaoriginals-titanforged-portrait-fade.jpg",
      "ga
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `games` | array |
| `games[]` | object |
| `games[].allowedCountries` | string |
| `games[].aspectRatio` | string |
| `games[].backgroundImageUrl` | string |
| `games[].blockedCountries` | string |
| `games[].desktop` | boolean |
| `games[].display` | string |
| `games[].externalId` | string |
| `games[].gameTags` | array |
| `games[].gameTags[]` | number |
| `games[].gameType` | string |
| `games[].id` | number |
| `games[].imageUrl` | string |
| `games[].imageVariants` | array |
| `games[].imageVariants[]` | string |
| `games[].mobile` | boolean |
| `games[].mobileExternalId` | string |
| `games[].name` | string |
| `games[].playForFun` | boolean |
| `games[].releaseDate` | number |
| `games[].studioId` | number |
| `studios` | array |
| `studios[]` | object |
| `studios[].allowedCountries` | string |
| `studios[].blockedCountries` | string |
| `studios[].blockedCurrencies` | string |
| `studios[].icon` | string |
| `studios[].id` | number |
| `studios[].name` | string |
| `studios[].popular` | boolean |

</details>

### `GET /rest/payments/deposit/context/cryptochill/USDT/USDT`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 505–505 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (111 B):

```json
{
  "minDeposit": 0,
  "maxDeposit": 2147483647,
  "providerProperties": {},
  "kycRequired": false,
  "isFirstTimeDeposit": false
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `isFirstTimeDeposit` | boolean |
| `kycRequired` | boolean |
| `maxDeposit` | number |
| `minDeposit` | number |
| `providerProperties` | object |

</details>

### `GET /rest/payments/methods`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 500–811 ms
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (8.3 KB):

```json
{
  "SAND": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "SAND token on Ethereum ERC20",
      "displayName": "SAND token",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ethereum ERC20",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "SHIB": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Shiba Inu (SHIB) Ethereum ERC20",
      "displayName": "Shiba Inu",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ethereum ERC20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "BSC BEP20",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "DOGE": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Dogecoin",
      "displayName": "Dogecoin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Dogecoin",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "USDT": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Tether USD (USDT) Ethereum ERC20",
      "displayName": "Tether USD",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ethereum ERC20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "TRON TRC20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Binance Smart Chain BEP20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Polygon",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Solana",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "uBTC": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Bitcoin On-chain",
      "displayName": "Bitcoin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": true,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Bitcoin On-chain",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Lightning Network",
          "amountRequired": true
        }
      ],
      "attributes": {}
    }
  ],
  "SOL": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Solana",
      "displayName": "Solana",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Solana",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "TON": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Toncoin",
      "displayName": "Toncoin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "The Open Network",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "BNB": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Binance Coin",
      "displayName": "Binance Coin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "recommendedWalletURL": "https://trustwallet.com",
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Binance Coin",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "XRP": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Ripple",
      "displayName": "Ripple",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ripple",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "ETH": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Ethereum",
      "displayName": "Ethereum",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ethereum",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "LTC": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "Litecoin",
      "displayName": "Litecoin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": true,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "recommendedWalletURL": "https://lite-wallet.org",
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Litecoin",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "USDC": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "USD Coin (USDC) Ethereum ERC20",
      "displayName": "USD Coin",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": false,
      "achBankTransfer": false,
      "canReuseAddress": true,
      "requireKycOnDeposit": false,
      "requireKycOnWithdraw": false,
      "isLatest": false,
      "isLatestCryptoDeposit": false,
      "isLatestCryptoWithdraw": false,
      "networks": [
        {
          "code": "<REDACTED>",
          "displayName": "Ethereum ERC20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Binance Smart Chain BEP20",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Polygon",
          "amountRequired": false
        },
        {
          "code": "<REDACTED>",
          "displayName": "Solana",
          "amountRequired": false
        }
      ],
      "attributes": {}
    }
  ],
  "TRX": [
    {
      "provider": "cryptochill",
      "code": "<REDACTED>",
      "name": "TRON TRC20",
      "displayName": "TRON TRC20",
      "amountRequired": false,
      "addressRequired": false,
      "destinationTag": false,
      "depositEnabled": true,
      "instantDepositEnabled": false,
      "withdrawEnabled": true,
      "networksEnabled": true,
      "zeroNetworkFee": false,
      "showNetworkFee": fa
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `BNB` | array |
| `BNB[]` | object |
| `BNB[].achBankTransfer` | boolean |
| `BNB[].addressRequired` | boolean |
| `BNB[].amountRequired` | boolean |
| `BNB[].attributes` | object |
| `BNB[].canReuseAddress` | boolean |
| `BNB[].code` | string |
| `BNB[].depositEnabled` | boolean |
| `BNB[].destinationTag` | boolean |
| `BNB[].displayName` | string |
| `BNB[].instantDepositEnabled` | boolean |
| `BNB[].isLatest` | boolean |
| `BNB[].isLatestCryptoDeposit` | boolean |
| `BNB[].isLatestCryptoWithdraw` | boolean |
| `BNB[].name` | string |
| `BNB[].networks` | array |
| `BNB[].networksEnabled` | boolean |
| `BNB[].networks[]` | object |
| `BNB[].provider` | string |
| `BNB[].recommendedWalletURL` | string |
| `BNB[].requireKycOnDeposit` | boolean |
| `BNB[].requireKycOnWithdraw` | boolean |
| `BNB[].showNetworkFee` | boolean |
| `BNB[].withdrawEnabled` | boolean |
| `BNB[].zeroNetworkFee` | boolean |
| `DOGE` | array |
| `DOGE[]` | object |
| `DOGE[].achBankTransfer` | boolean |
| `DOGE[].addressRequired` | boolean |
| `DOGE[].amountRequired` | boolean |
| `DOGE[].attributes` | object |
| `DOGE[].canReuseAddress` | boolean |
| `DOGE[].code` | string |
| `DOGE[].depositEnabled` | boolean |
| `DOGE[].destinationTag` | boolean |
| `DOGE[].displayName` | string |
| `DOGE[].instantDepositEnabled` | boolean |
| `DOGE[].isLatest` | boolean |
| `DOGE[].isLatestCryptoDeposit` | boolean |
| `DOGE[].isLatestCryptoWithdraw` | boolean |
| `DOGE[].name` | string |
| `DOGE[].networks` | array |
| `DOGE[].networksEnabled` | boolean |
| `DOGE[].networks[]` | object |
| `DOGE[].provider` | string |
| `DOGE[].requireKycOnDeposit` | boolean |
| `DOGE[].requireKycOnWithdraw` | boolean |
| `DOGE[].showNetworkFee` | boolean |
| `DOGE[].withdrawEnabled` | boolean |
| `DOGE[].zeroNetworkFee` | boolean |
| `ETH` | array |
| `ETH[]` | object |
| `ETH[].achBankTransfer` | boolean |
| `ETH[].addressRequired` | boolean |
| `ETH[].amountRequired` | boolean |
| `ETH[].attributes` | object |
| `ETH[].canReuseAddress` | boolean |
| `ETH[].code` | string |
| `ETH[].depositEnabled` | boolean |
| `ETH[].destinationTag` | boolean |
| `ETH[].displayName` | string |
| `ETH[].instantDepositEnabled` | boolean |
| `ETH[].isLatest` | boolean |
| `ETH[].isLatestCryptoDeposit` | boolean |
| `ETH[].isLatestCryptoWithdraw` | boolean |
| `ETH[].name` | string |
| `ETH[].networks` | array |
| `ETH[].networksEnabled` | boolean |
| `ETH[].networks[]` | object |
| `ETH[].provider` | string |
| `ETH[].requireKycOnDeposit` | boolean |
| `ETH[].requireKycOnWithdraw` | boolean |
| `ETH[].showNetworkFee` | boolean |
| `ETH[].withdrawEnabled` | boolean |
| `ETH[].zeroNetworkFee` | boolean |
| `LTC` | array |
| `LTC[]` | object |
| `LTC[].achBankTransfer` | boolean |
| `LTC[].addressRequired` | boolean |
| `LTC[].amountRequired` | boolean |
| `LTC[].attributes` | object |
| `LTC[].canReuseAddress` | boolean |
| `LTC[].code` | string |
| `LTC[].depositEnabled` | boolean |
| `LTC[].destinationTag` | boolean |
| `LTC[].displayName` | string |
| `LTC[].instantDepositEnabled` | boolean |
| `LTC[].isLatest` | boolean |
| `LTC[].isLatestCryptoDeposit` | boolean |
| `LTC[].isLatestCryptoWithdraw` | boolean |
| `LTC[].name` | string |
| `LTC[].networks` | array |
| `LTC[].networksEnabled` | boolean |
| `LTC[].networks[]` | object |
| `LTC[].provider` | string |
| `LTC[].recommendedWalletURL` | string |
| `LTC[].requireKycOnDeposit` | boolean |
| `LTC[].requireKycOnWithdraw` | boolean |
| `LTC[].showNetworkFee` | boolean |
| `LTC[].withdrawEnabled` | boolean |
| `LTC[].zeroNetworkFee` | boolean |
| `SAND` | array |
| `SAND[]` | object |
| `SAND[].achBankTransfer` | boolean |
| `SAND[].addressRequired` | boolean |
| `SAND[].amountRequired` | boolean |
| `SAND[].attributes` | object |
| `SAND[].canReuseAddress` | boolean |
| `SAND[].code` | string |
| `SAND[].depositEnabled` | boolean |
| `SAND[].destinationTag` | boolean |
| `SAND[].displayName` | string |
| `SAND[].instantDepositEnabled` | boolean |
| `SAND[].isLatest` | boolean |
| `SAND[].isLatestCryptoDeposit` | boolean |
| `SAND[].isLatestCryptoWithdraw` | boolean |
| `SAND[].name` | string |
| `SAND[].networks` | array |
| `SAND[].networksEnabled` | boolean |
| `SAND[].networks[]` | object |
| `SAND[].provider` | string |
| `SAND[].requireKycOnDeposit` | boolean |
| `SAND[].requireKycOnWithdraw` | boolean |
| `SAND[].showNetworkFee` | boolean |
| `SAND[].withdrawEnabled` | boolean |
| `SAND[].zeroNetworkFee` | boolean |
| `SHIB` | array |
| `SHIB[]` | object |
| `SHIB[].achBankTransfer` | boolean |
| `SHIB[].addressRequired` | boolean |
| `SHIB[].amountRequired` | boolean |
| `SHIB[].attributes` | object |
| `SHIB[].canReuseAddress` | boolean |
| `SHIB[].code` | string |
| `SHIB[].depositEnabled` | boolean |
| `SHIB[].destinationTag` | boolean |
| `SHIB[].displayName` | string |
| `SHIB[].instantDepositEnabled` | boolean |
| `SHIB[].isLatest` | boolean |
| `SHIB[].isLatestCryptoDeposit` | boolean |
| `SHIB[].isLatestCryptoWithdraw` | boolean |
| `SHIB[].name` | string |
| `SHIB[].networks` | array |
| `SHIB[].networksEnabled` | boolean |
| `SHIB[].networks[]` | object |
| `SHIB[].provider` | string |
| `SHIB[].requireKycOnDeposit` | boolean |
| `SHIB[].requireKycOnWithdraw` | boolean |
| `SHIB[].showNetworkFee` | boolean |
| `SHIB[].withdrawEnabled` | boolean |
| `SHIB[].zeroNetworkFee` | boolean |
| `SOL` | array |
| `SOL[]` | object |
| `SOL[].achBankTransfer` | boolean |
| `SOL[].addressRequired` | boolean |
| `SOL[].amountRequired` | boolean |
| `SOL[].attributes` | object |
| `SOL[].canReuseAddress` | boolean |
| `SOL[].code` | string |
| `SOL[].depositEnabled` | boolean |
| `SOL[].destinationTag` | boolean |
| `SOL[].displayName` | string |
| `SOL[].instantDepositEnabled` | boolean |
| `SOL[].isLatest` | boolean |
| `SOL[].isLatestCryptoDeposit` | boolean |
| `SOL[].isLatestCryptoWithdraw` | boolean |
| `SOL[].name` | string |
| `SOL[].networks` | array |
| `SOL[].networksEnabled` | boolean |
| `SOL[].networks[]` | object |
| `SOL[].provider` | string |
| `SOL[].requireKycOnDeposit` | boolean |
| `SOL[].requireKycOnWithdraw` | boolean |
| `SOL[].showNetworkFee` | boolean |
| `SOL[].withdrawEnabled` | boolean |
| `SOL[].zeroNetworkFee` | boolean |
| `TON` | array |
| `TON[]` | object |
| `TON[].achBankTransfer` | boolean |
| `TON[].addressRequired` | boolean |
| `TON[].amountRequired` | boolean |
| `TON[].attributes` | object |
| `TON[].canReuseAddress` | boolean |
| `TON[].code` | string |
| `TON[].depositEnabled` | boolean |
| `TON[].destinationTag` | boolean |
| `TON[].displayName` | string |
| `TON[].instantDepositEnabled` | boolean |
| `TON[].isLatest` | boolean |
| `TON[].isLatestCryptoDeposit` | boolean |
| `TON[].isLatestCryptoWithdraw` | boolean |
| `TON[].name` | string |
| `TON[].networks` | array |
| `TON[].networksEnabled` | boolean |
| `TON[].networks[]` | object |
| `TON[].provider` | string |
| `TON[].requireKycOnDeposit` | boolean |
| `TON[].requireKycOnWithdraw` | boolean |
| `TON[].showNetworkFee` | boolean |
| `TON[].withdrawEnabled` | boolean |
| `TON[].zeroNetworkFee` | boolean |
| `TRX` | array |
| `TRX[]` | object |
| `TRX[].achBankTransfer` | boolean |
| `TRX[].addressRequired` | boolean |
| `TRX[].amountRequired` | boolean |
| `TRX[].attributes` | object |
| `TRX[].canReuseAddress` | boolean |
| `TRX[].code` | string |
| `TRX[].depositEnabled` | boolean |
| `TRX[].destinationTag` | boolean |
| `TRX[].displayName` | string |
| `TRX[].instantDepositEnabled` | boolean |
| `TRX[].isLatest` | boolean |
| `TRX[].isLatestCryptoDeposit` | boolean |
| `TRX[].isLatestCryptoWithdraw` | boolean |
| `TRX[].name` | string |
| `TRX[].networks` | array |
| `TRX[].networksEnabled` | boolean |
| `TRX[].networks[]` | object |
| `TRX[].provider` | string |
| `TRX[].recommendedWalletURL` | string |
| `TRX[].requireKycOnDeposit` | boolean |
| `TRX[].requireKycOnWithdraw` | boolean |
| `TRX[].showNetworkFee` | boolean |
| `TRX[].withdrawEnabled` | boolean |
| `TRX[].zeroNetworkFee` | boolean |
| `USDC` | array |
| `USDC[]` | object |
| `USDC[].achBankTransfer` | boolean |
| `USDC[].addressRequired` | boolean |
| `USDC[].amountRequired` | boolean |
| `USDC[].attributes` | object |
| `USDC[].canReuseAddress` | boolean |
| `USDC[].code` | string |
| `USDC[].depositEnabled` | boolean |
| `USDC[].destinationTag` | boolean |
| `USDC[].displayName` | string |
| `USDC[].instantDepositEnabled` | boolean |
| `USDC[].isLatest` | boolean |
| `USDC[].isLatestCryptoDeposit` | boolean |
| `USDC[].isLatestCryptoWithdraw` | boolean |
| `USDC[].name` | string |
| `USDC[].networks` | array |
| `USDC[].networksEnabled` | boolean |
| `USDC[].networks[]` | object |
| `USDC[].provider` | string |
| `USDC[].requireKycOnDeposit` | boolean |
| `USDC[].requireKycOnWithdraw` | boolean |
| `USDC[].showNetworkFee` | boolean |
| `USDC[].withdrawEnabled` | boolean |
| `USDC[].zeroNetworkFee` | boolean |
| `USDT` | array |
| `USDT[]` | object |
| `USDT[].achBankTransfer` | boolean |
| `USDT[].addressRequired` | boolean |
| `USDT[].amountRequired` | boolean |
| `USDT[].attributes` | object |
| `USDT[].canReuseAddress` | boolean |
| `USDT[].code` | string |
| `USDT[].depositEnabled` | boolean |
| `USDT[].destinationTag` | boolean |
| `USDT[].displayName` | string |
| `USDT[].instantDepositEnabled` | boolean |
| `USDT[].isLatest` | boolean |
| `USDT[].isLatestCryptoDeposit` | boolean |
| `USDT[].isLatestCryptoWithdraw` | boolean |
| `USDT[].name` | string |
| `USDT[].networks` | array |
| `USDT[].networksEnabled` | boolean |
| `USDT[].networks[]` | object |
| `USDT[].provider` | string |
| `USDT[].requireKycOnDeposit` | boolean |
| `USDT[].requireKycOnWithdraw` | boolean |
| `USDT[].showNetworkFee` | boolean |
| `USDT[].withdrawEnabled` | boolean |
| `USDT[].zeroNetworkFee` | boolean |
| `XRP` | array |
| `XRP[]` | object |
| `XRP[].achBankTransfer` | boolean |
| `XRP[].addressRequired` | boolean |
| `XRP[].amountRequired` | boolean |
| `XRP[].attributes` | object |
| `XRP[].canReuseAddress` | boolean |
| `XRP[].code` | string |
| `XRP[].depositEnabled` | boolean |
| `XRP[].destinationTag` | boolean |
| `XRP[].displayName` | string |
| `XRP[].instantDepositEnabled` | boolean |
| `XRP[].isLatest` | boolean |
| `XRP[].isLatestCryptoDeposit` | boolean |
| `XRP[].isLatestCryptoWithdraw` | boolean |
| `XRP[].name` | string |
| `XRP[].networks` | array |
| `XRP[].networksEnabled` | boolean |
| `XRP[].networks[]` | object |
| `XRP[].provider` | string |
| `XRP[].requireKycOnDeposit` | boolean |
| `XRP[].requireKycOnWithdraw` | boolean |
| `XRP[].showNetworkFee` | boolean |
| `XRP[].withdrawEnabled` | boolean |
| `XRP[].zeroNetworkFee` | boolean |
| `uBTC` | array |
| `uBTC[]` | object |
| `uBTC[].achBankTransfer` | boolean |
| `uBTC[].addressRequired` | boolean |
| `uBTC[].amountRequired` | boolean |
| `uBTC[].attributes` | object |
| `uBTC[].canReuseAddress` | boolean |
| `uBTC[].code` | string |
| `uBTC[].depositEnabled` | boolean |
| `uBTC[].destinationTag` | boolean |
| `uBTC[].displayName` | string |
| `uBTC[].instantDepositEnabled` | boolean |
| `uBTC[].isLatest` | boolean |
| `uBTC[].isLatestCryptoDeposit` | boolean |
| `uBTC[].isLatestCryptoWithdraw` | boolean |
| `uBTC[].name` | string |
| `uBTC[].networks` | array |
| `uBTC[].networksEnabled` | boolean |
| `uBTC[].networks[]` | object |
| `uBTC[].provider` | string |
| `uBTC[].requireKycOnDeposit` | boolean |
| `uBTC[].requireKycOnWithdraw` | boolean |
| `uBTC[].showNetworkFee` | boolean |
| `uBTC[].withdrawEnabled` | boolean |
| `uBTC[].zeroNetworkFee` | boolean |

</details>

### `GET /rest/sportsbook/betby/launch/USDT/pt`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 500–500 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (726 B):

```json
{
  "config": {
    "brand_id": "2384090534298923008",
    "themeName": "betpanda3",
    "currency": "USD",
    "stickyTop": 64,
    "betSlipOffsetTop": 57,
    "betSlipOffsetBottom": 0,
    "betSlipOffsetRight": 110,
    "betslipZIndex": 888,
    "stickyTopMobile": 68,
    "betSlipOffsetTopMobile": 0,
    "betSlipOffsetBottomMobile": 56,
    "betSlipOffsetRightMobile": 5,
    "betslipZIndexMobile": 888
  },
  "token": "<REDACTED>",
  "kycRequired": false
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `config` | object |
| `config.betSlipOffsetBottom` | number |
| `config.betSlipOffsetBottomMobile` | number |
| `config.betSlipOffsetRight` | number |
| `config.betSlipOffsetRightMobile` | number |
| `config.betSlipOffsetTop` | number |
| `config.betSlipOffsetTopMobile` | number |
| `config.betslipZIndex` | number |
| `config.betslipZIndexMobile` | number |
| `config.brand_id` | string |
| `config.currency` | string |
| `config.stickyTop` | number |
| `config.stickyTopMobile` | number |
| `config.themeName` | string |
| `kycRequired` | boolean |
| `token` | string |

</details>

### `GET /rest/token/all`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 809–809 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (109 B):

```json
[
  {
    "device": "Windows",
    "hasExpired": false,
    "id": 82516693
  },
  {
    "device": "Windows",
    "hasExpired": false,
    "id": 82516704
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].device` | string |
| `[].hasExpired` | boolean |
| `[].id` | number |

</details>

### `GET /rest/user-game-reward/stream`

- **Status:** 200
- **Content-Type:** `text/event-stream`
- **Tempo:** 492–492 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: text/event-stream
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (12 B):

```
[unreadable]
```

### `GET /rest/user/details`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 558–869 ms
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2.5 KB):

```json
{
  "loggedIn": true,
  "userUid": "9QM4XN9",
  "blocked": false,
  "emailVerified": true,
  "newUser": false,
  "blockedStatus": "NONE",
  "attributes": {
    "preferredFiatExchangeCurrency": "USD",
    "displayFiatExchangeIfAvailable": "true"
  },
  "responseStatus": "NONE",
  "userSettings": {
    "noOfLogin": "3"
  },
  "email": "janoscki@hotmail.com",
  "kycVerified": false,
  "country": "BR",
  "locale": "pt",
  "kycStatus": "NOT_STARTED",
  "kycFunctions": [],
  "currencies": [
    {
      "code": "<REDACTED>",
      "fractionalDigits": 2,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Bitcoin",
      "prefixSymbol": "μ₿ ",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Ethereum",
      "prefixSymbol": "Ξ",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Litecoin",
      "prefixSymbol": "Ł",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Binance Coin",
      "prefixSymbol": "",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 2,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Tether USD",
      "prefixSymbol": "$",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 6,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Ripple",
      "prefixSymbol": "x",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Dogecoin",
      "prefixSymbol": "Ɖ",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 6,
      "visible": true,
      "cryptoCurrency": true,
      "name": "TRON",
      "prefixSymbol": "TRX",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Shiba Inu",
      "prefixSymbol": "",
      "postfixSymbol": " SHIB",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "SAND (ERC20)",
      "prefixSymbol": "",
      "postfixSymbol": "SAND",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 2,
      "visible": true,
      "cryptoCurrency": true,
      "name": "USD Coin",
      "prefixSymbol": "$",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Solana",
      "prefixSymbol": "SOL",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Toncoin",
      "prefixSymbol": "TON",
      "postfixSymbol": "",
      "cryptoExchangeEnabled": false
    }
  ],
  "mfaStatus": "DISABLED",
  "phoneNumberVerified": false,
  "principalVerified": true,
  "oneTimeTokenLogin": false,
  "currentLevel": 0
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `attributes` | object |
| `attributes.displayFiatExchangeIfAvailable` | string |
| `attributes.preferredCashbackCurrency` | string |
| `attributes.preferredCurrency` | string |
| `attributes.preferredFiatExchangeCurrency` | string |
| `blocked` | boolean |
| `blockedStatus` | string |
| `country` | string |
| `currencies` | array |
| `currencies[]` | object |
| `currencies[].code` | string |
| `currencies[].cryptoCurrency` | boolean |
| `currencies[].cryptoExchangeEnabled` | boolean |
| `currencies[].fractionalDigits` | number |
| `currencies[].name` | string |
| `currencies[].postfixSymbol` | string |
| `currencies[].prefixSymbol` | string |
| `currencies[].visible` | boolean |
| `currentLevel` | number |
| `email` | string |
| `emailVerified` | boolean |
| `kycFunctions` | array |
| `kycStatus` | string |
| `kycVerified` | boolean |
| `locale` | string |
| `loggedIn` | boolean |
| `mfaStatus` | string |
| `newUser` | boolean |
| `oneTimeTokenLogin` | boolean |
| `phoneNumberVerified` | boolean |
| `principalVerified` | boolean |
| `responseStatus` | string |
| `userSettings` | object |
| `userSettings.noOfLogin` | string |
| `userUid` | string |

</details>

### `GET /rest/user/level`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 496–1179 ms
- **Chamado 3×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (104 B):

```json
{
  "currentLevel": 0,
  "nextLevelProgressionPercentage": 0,
  "currentLevelName": "none",
  "nextLevelName": "bronze"
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `currentLevel` | number |
| `currentLevelName` | string |
| `nextLevelName` | string |
| `nextLevelProgressionPercentage` | number |

</details>

### `GET /rest/user/settings/lastSeenBonusOffer`

- **Status:** 200
- **Tempo:** 815–815 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta:** vazio.

### `GET /rest/user/sso/list`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 813–813 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET /rest/user/upcoming-cashbacks`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 832–844 ms
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (121 B):

```json
[
  {
    "calculationTime": 1797224403666,
    "scheduled": 1797426000000,
    "amount": 0,
    "payoutOngoing": false,
    "notEligibleReason": "NONE"
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].amount` | number |
| `[].calculationTime` | number |
| `[].notEligibleReason` | string |
| `[].payoutOngoing` | boolean |
| `[].scheduled` | number |

</details>

### `GET /rest/user/widget-authentication`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 837–837 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (122 B):

```json
[
  {
    "token": "<REDACTED>",
    "authenticationRequired": true,
    "variableName": "novaRaffle",
    "error": false
  }
]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |
| `[]` | object |
| `[].authenticationRequired` | boolean |
| `[].error` | boolean |
| `[].token` | string |
| `[].variableName` | string |

</details>

### `GET https://eu.novacloud.one/api/raffles/tickets/unseen`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 337–337 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (2 B):

```json
[]
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | array |

</details>

### `GET https://eu.novacloud.one/api/v1/players/identity`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 800–800 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (150 B):

```json
{
  "userId": "EU-259722",
  "operatorId": "EU-OP-00003",
  "operatorName": "betpanda",
  "environment": "EU",
  "operatorPlayerId": 358413,
  "operatorPlayerUid": "9QM4XN9"
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `environment` | string |
| `operatorId` | string |
| `operatorName` | string |
| `operatorPlayerId` | number |
| `operatorPlayerUid` | string |
| `userId` | string |

</details>

### `GET https://eu.novacloud.one/api/v1/races/active`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 174–636 ms
- **Query real:** `product=SPORTSBOOK`
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (18 B):

```json
{
  "activeRaces": []
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `activeRaces` | array |

</details>

### `GET https://eu.novacloud.one/api/v1/spin-the-wheel/wheels`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 344–344 ms
- **Query real:** `status=ACTIVE&page=0&pageSize=20`
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (64 B):

```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `items` | array |
| `page` | number |
| `size` | number |
| `totalElements` | number |
| `totalPages` | number |

</details>

### `GET https://eu.novacloud.one/api/v2/challenge-progress`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 635–635 ms
- **Query real:** `product=SPORTSBOOK&page=0&pageSize=100`
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (77 B):

```json
{
  "content": {
    "items": []
  },
  "page": 0,
  "size": 100,
  "totalElements": 0,
  "totalPages": 0
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `content` | object |
| `content.items` | array |
| `page` | number |
| `size` | number |
| `totalElements` | number |
| `totalPages` | number |

</details>

### `GET https://eu.novacloud.one/api/widgets/visibility`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 800–800 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Content-Type: application/json
X-Nova-Token: <REDACTED>
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (196 B):

```json
{
  "visibility": {
    "RAFFLES": true,
    "BET_BEHIND": false,
    "CHALLENGES": false,
    "BET_STREAM": true,
    "SPIN_THE_WHEEL": true,
    "JOURNEYS": false,
    "JACKPOT": false,
    "DROP_CODES": true,
    "RACES": true
  },
  "defaultCurrency": null
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `defaultCurrency` | null |
| `visibility` | object |
| `visibility.BET_BEHIND` | boolean |
| `visibility.BET_STREAM` | boolean |
| `visibility.CHALLENGES` | boolean |
| `visibility.DROP_CODES` | boolean |
| `visibility.JACKPOT` | boolean |
| `visibility.JOURNEYS` | boolean |
| `visibility.RACES` | boolean |
| `visibility.RAFFLES` | boolean |
| `visibility.SPIN_THE_WHEEL` | boolean |

</details>

### `GET https://flags.betpanda.io/internal/v1/evaluation/snapshot/namespace/default`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 163–463 ms
- **Chamado 8×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json
x-flipt-accept-server-version: 1.47.0
x-flipt-environment: betpanda
```

**Corpo do pedido:** vazio.

**Corpo da resposta** (3.8 KB):

```json
{
  "namespace": {
    "key": "default"
  },
  "flags": [
    {
      "key": "test",
      "name": "test",
      "description": "",
      "enabled": true,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    },
    {
      "key": "refer-a-friend",
      "name": "refer-a-friend",
      "description": "",
      "enabled": false,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": [
        {
          "type": "SEGMENT_ROLLOUT_TYPE",
          "rank": 1,
          "segment": {
            "value": true,
            "segmentOperator": "OR_SEGMENT_OPERATOR",
            "segments": [
              {
                "key": "vip-level-2-or-above",
                "name": "vip level 2 or above",
                "description": "",
                "matchType": "ALL_SEGMENT_MATCH_TYPE",
                "constraints": [
                  {
                    "type": "NUMBER_CONSTRAINT_COMPARISON_TYPE",
                    "property": "vipLevel",
                    "operator": "gte",
                    "value": "2"
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "key": "public-profile",
      "name": "public-profile",
      "description": "",
      "enabled": false,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    },
    {
      "key": "poker-web-component",
      "name": "poker-web-component",
      "description": "",
      "enabled": false,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    },
    {
      "key": "rakeback",
      "name": "rakeback",
      "description": "",
      "enabled": false,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    },
    {
      "key": "cashback-v2-payout-mode",
      "name": "cashback-v2-payout-mode",
      "description": "",
      "enabled": false,
      "type": "VARIANT_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [
        {
          "id": "922faede-a21d-4871-80e8-ea1a4ed5a93f",
          "segments": [
            {
              "key": "all-users",
              "name": "All users",
              "description": "",
              "matchType": "ALL_SEGMENT_MATCH_TYPE",
              "constraints": []
            }
          ],
          "rank": 1,
          "segmentOperator": "OR_SEGMENT_OPERATOR",
          "distributions": [
            {
              "ruleId": "922faede-a21d-4871-80e8-ea1a4ed5a93f",
              "variantKey": "shadow",
              "variantAttachment": "{}",
              "rollout": 100
            }
          ]
        }
      ],
      "rollouts": [],
      "defaultVariant": {
        "id": "cashback-v2-payout-mode/shadow",
        "key": "shadow",
        "attachment": "{}"
      }
    },
    {
      "key": "admin-casino-enforced-thumbnail-style",
      "name": "admin-casino-enforced-thumbnail-style",
      "description": "",
      "enabled": true,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": [
        {
          "type": "SEGMENT_ROLLOUT_TYPE",
          "rank": 1,
          "segment": {
            "value": true,
            "segmentOperator": "OR_SEGMENT_OPERATOR",
            "segments": [
              {
                "key": "internal-user",
                "name": "Internal User",
                "description": "",
                "matchType": "ALL_SEGMENT_MATCH_TYPE",
                "constraints": [
                  {
                    "type": "STRING_CONSTRAINT_COMPARISON_TYPE",
                    "property": "email",
                    "operator": "contains",
                    "value": "@cubeia.com"
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "key": "casino-enforced-thumbnail-style",
      "name": "casino-enforced-thumbnail-style",
      "description": "",
      "enabled": false,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": [
        {
          "type": "SEGMENT_ROLLOUT_TYPE",
          "rank": 1,
          "segment": {
            "value": true,
            "segmentOperator": "OR_SEGMENT_OPERATOR",
            "segments": [
              {
                "key": "internal-user",
                "name": "Internal User",
                "description": "",
                "matchType": "ALL_SEGMENT_MATCH_TYPE",
                "constraints": [
                  {
                    "type": "STRING_CONSTRAINT_COMPARISON_TYPE",
                    "property": "email",
                    "operator": "contains",
                    "value": "@cubeia.com"
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "key": "rewards-live-stream",
      "name": "rewards-live-stream",
      "description": "rewards-live-stream",
      "enabled": true,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    },
    {
      "key": "qtech-plain-player-id",
      "name": "qtech-plain-player-id",
      "description": "",
      "enabled": true,
      "type": "BOOLEAN_FLAG_TYPE",
      "createdAt": "2026-12-14T03:32:54.919876Z",
      "updatedAt": "2026-12-14T03:32:54.919876Z",
      "rules": [],
      "rollouts": []
    }
  ],
  "digest": "d89dc3ad9f5509c24737cca029e9b242ca9c8db8"
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `digest` | string |
| `flags` | array |
| `flags[]` | object |
| `flags[].createdAt` | string |
| `flags[].description` | string |
| `flags[].enabled` | boolean |
| `flags[].key` | string |
| `flags[].name` | string |
| `flags[].rollouts` | array |
| `flags[].rules` | array |
| `flags[].type` | string |
| `flags[].updatedAt` | string |
| `namespace` | object |
| `namespace.key` | string |

</details>

### `POST /rest/messages/list`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 501–501 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
```

**Corpo do pedido** (41 B):

```json
{
  "limit": 20,
  "offset": 0,
  "ascending": false
}
```

**Corpo da resposta** (34 B):

```json
{
  "messages": [],
  "unreadMessages": 0
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `messages` | array |
| `unreadMessages` | number |

</details>

### `POST /rest/payments/list-projections`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 496–781 ms
- **Chamado 52×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json
Content-Type: application/json
```

**Corpo do pedido** (167 B):

```json
{
  "listRequest": {
    "offset": 0,
    "limit": 10
  },
  "statuses": [
    "COMPLETED",
    "CANCELED",
    "FAILED",
    "FAILED_PERMANENTLY",
    "PENDING",
    "RESOLVED",
    "INITIATED",
    "SETTLING"
  ],
  "currency": "USDT"
}
```

**Corpo da resposta** (26 B):

```json
{
  "items": [],
  "paged": false
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `items` | array |
| `paged` | boolean |

</details>

### `POST /rest/payments/payment-dialog/cryptochill`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 529–529 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json
Content-Type: application/json
```

**Corpo do pedido** (101 B):

```json
{
  "type": "DEPOSIT",
  "currencyCode": "USDT",
  "method": "USDT-SOL",
  "reuseAddressIfPossible": true,
  "amount": 0
}
```

**Corpo da resposta** (835 B):

```json
{
  "uid": "2e98604e-7f87-4f37-8d59-54750199239a",
  "payment": {
    "id": 7947185,
    "userId": 358413,
    "provider": "cryptochill",
    "uid": "2e98604e-7f87-4f37-8d59-54750199239a",
    "type": "DEPOSIT",
    "status": "INITIATED",
    "amount": 0,
    "amountEuro": 0,
    "currency": "USDT",
    "created": 1797226597540,
    "updated": 1797226597540,
    "order": {
      "uid": "2e98604e-7f87-4f37-8d59-54750199239a",
      "type": "DEPOSIT",
      "amount": 0,
      "currencyCode": "USDT",
      "customerInfo": {
        "userId": 358413,
        "countryCode": "BR",
        "email": "janoscki@hotmail.com"
      },
      "method": "USDT-SOL",
      "requestKyc": false,
      "priority": "MEDIUM",
      "reuseAddressIfPossible": true,
      "allBankAdmitted": false
    },
    "attributes": {
      "PAYMENT_METHOD": "USDT-SOL"
    },
    "finalized": true,
    "cancellableByPlayer": false
  },
  "customContext": {
    "address": "<REDACTED>",
    "currency": "USDT",
    "network": "SOL",
    "networkName": "Solana",
    "coinName": "Tether USD"
  }
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `customContext` | object |
| `customContext.address` | string |
| `customContext.coinName` | string |
| `customContext.currency` | string |
| `customContext.network` | string |
| `customContext.networkName` | string |
| `payment` | object |
| `payment.amount` | number |
| `payment.amountEuro` | number |
| `payment.attributes` | object |
| `payment.attributes.PAYMENT_METHOD` | string |
| `payment.cancellableByPlayer` | boolean |
| `payment.created` | number |
| `payment.currency` | string |
| `payment.finalized` | boolean |
| `payment.id` | number |
| `payment.order` | object |
| `payment.order.allBankAdmitted` | boolean |
| `payment.order.amount` | number |
| `payment.order.currencyCode` | string |
| `payment.order.customerInfo` | object |
| `payment.order.customerInfo.countryCode` | string |
| `payment.order.customerInfo.email` | string |
| `payment.order.customerInfo.userId` | number |
| `payment.order.method` | string |
| `payment.order.priority` | string |
| `payment.order.requestKyc` | boolean |
| `payment.order.reuseAddressIfPossible` | boolean |
| `payment.order.type` | string |
| `payment.order.uid` | string |
| `payment.provider` | string |
| `payment.status` | string |
| `payment.type` | string |
| `payment.uid` | string |
| `payment.updated` | number |
| `payment.userId` | number |
| `uid` | string |

</details>

### `POST /rest/transaction/list`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 499–506 ms
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
```

**Corpo do pedido** (57 B):

```json
{
  "offset": 0,
  "limit": 20,
  "currency": "USDT",
  "type": "CASINO"
}
```

**Corpo da resposta** (19 B):

```json
{
  "transactions": []
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `transactions` | array |

</details>

### `POST /rest/user-game-reward/list`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 497–741 ms
- **Chamado 2×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
```

**Corpo do pedido** (61 B):

```json
{
  "limit": 100,
  "offset": 0,
  "status": "NEW",
  "excludeExpired": true
}
```

**Corpo da resposta** (61 B):

```json
{
  "nrOfResults": 0,
  "items": [],
  "queryOffset": 0,
  "queryLimit": 100
}
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `items` | array |
| `nrOfResults` | number |
| `queryLimit` | number |
| `queryOffset` | number |

</details>

### `POST /rest/user/account-balances-and-bonuses`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 510–817 ms
- **Chamado 16×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
```

**Corpo do pedido** (21 B):

```json
{
  "skipBalance": false
}
```

**Corpo da resposta** (8.9 KB):

```json
{
  "activeOfferList": [],
  "activeBonusList": [],
  "accountBalanceList": [
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "uBTC",
        "fractionalDigits": 2,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "uBTC",
        "fractionalDigits": 2,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "USDT",
        "fractionalDigits": 2,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "USDT",
        "fractionalDigits": 2,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "ETH",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "ETH",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "SOL",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "SOL",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "XRP",
        "fractionalDigits": 6,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "XRP",
        "fractionalDigits": 6,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "USDC",
        "fractionalDigits": 2,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "USDC",
        "fractionalDigits": 2,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "TRX",
        "fractionalDigits": 6,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "TRX",
        "fractionalDigits": 6,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "LTC",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "LTC",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "BNB",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "BNB",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "DOGE",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "DOGE",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "SHIB",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "SHIB",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "TON",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "TON",
        "fractionalDigits": 8,
        "amount": 0
      }
    },
    {
      "role": "MAIN",
      "balance": {
        "currencyCode": "SAND",
        "fractionalDigits": 8,
        "amount": 0
      },
      "reservedBonus": {
        "currencyCode": "SAND",
        "fractionalDigits": 8,
        "amount": 0
      }
    }
  ],
  "currencyDefinitionList": [
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Binance Coin",
      "prefixSymbol": "",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 413,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 445.4754289994555,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Dogecoin",
      "prefixSymbol": "Ɖ",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.04464983,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 0.048160780082331135,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Ethereum",
      "prefixSymbol": "Ξ",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 1366.15,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 1473.574472948199,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Litecoin",
      "prefixSymbol": "Ł",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 37.16,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 40.08200227995101,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "SAND (ERC20)",
      "prefixSymbol": "",
      "postfixSymbol": "SAND",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.02617131,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 0.028229238619195497,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Shiba Inu",
      "prefixSymbol": "",
      "postfixSymbol": " SHIB",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.00000304,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 0.00000327904431999599,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Solana",
      "prefixSymbol": "SOL",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 53.69,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 57.911805769929224,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 8,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Toncoin",
      "prefixSymbol": "TON",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.711156,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 0.7670763297470625,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 6,
      "visible": true,
      "cryptoCurrency": true,
      "name": "TRON",
      "prefixSymbol": "TRX",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.257252,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "Euro",
            "prefixSymbol": "€",
            "postfixSymbol": ""
          }
        },
        "USD": {
          "rate": 0.27748049651566087,
          "currencyDefinition": {
            "code": "<REDACTED>",
            "fractionalDigits": 2,
            "visible": false,
            "cryptoCurrency": false,
            "name": "US Dollar",
            "prefixSymbol": "$",
            "postfixSymbol": ""
          }
        }
      }
    },
    {
      "code": "<REDACTED>",
      "fractionalDigits": 2,
      "visible": true,
      "cryptoCurrency": true,
      "name": "Bitcoin",
      "prefixSymbol": "μ₿ ",
      "postfixSymbol": "",
      "cryptoPrices": {
        "EUR": {
          "rate": 0.043862,
          "curren
```

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `accountBalanceList` | array |
| `accountBalanceList[]` | object |
| `accountBalanceList[].balance` | object |
| `accountBalanceList[].balance.amount` | number |
| `accountBalanceList[].balance.currencyCode` | string |
| `accountBalanceList[].balance.fractionalDigits` | number |
| `accountBalanceList[].reservedBonus` | object |
| `accountBalanceList[].reservedBonus.amount` | number |
| `accountBalanceList[].reservedBonus.currencyCode` | string |
| `accountBalanceList[].reservedBonus.fractionalDigits` | number |
| `accountBalanceList[].role` | string |
| `activeBonusList` | array |
| `activeOfferList` | array |
| `currencyDefinitionList` | array |
| `currencyDefinitionList[]` | object |
| `currencyDefinitionList[].code` | string |
| `currencyDefinitionList[].cryptoCurrency` | boolean |
| `currencyDefinitionList[].cryptoPrices` | object |
| `currencyDefinitionList[].cryptoPrices.EUR` | object |
| `currencyDefinitionList[].cryptoPrices.USD` | object |
| `currencyDefinitionList[].fractionalDigits` | number |
| `currencyDefinitionList[].name` | string |
| `currencyDefinitionList[].postfixSymbol` | string |
| `currencyDefinitionList[].prefixSymbol` | string |
| `currencyDefinitionList[].visible` | boolean |
| `messages` | object |
| `messages.messages` | array |
| `messages.unreadMessages` | number |

</details>

### `POST /rest/user/authenticate`

- **Status:** 200
- **Content-Type:** `application/json`
- **Tempo:** 1269–1269 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
x-captcha-token: <REDACTED>
```

**Corpo do pedido** (193 B):

```json
{
  "appMode": "NONE",
  "email": "janoscki@hotmail.com",
  "password": "<REDACTED>",
  "generateLoginToken": false,
  "device": "Windows",
  "deviceId": "df8277de59d3201b82bc5b9c9de7902f",
  "verification": "EMAIL"
}
```

**Corpo da resposta** (517 B):

```json
{
  "user": {
    "userUid": "9QM4XN9",
    "blocked": false,
    "emailVerified": true,
    "newUser": false,
    "blockedStatus": "NONE",
    "attributes": {
      "preferredFiatExchangeCurrency": "USD",
      "displayFiatExchangeIfAvailable": "true"
    },
    "responseStatus": "SUCCESS",
    "userSettings": {
      "noOfLogin": "2"
    },
    "email": "janoscki@hotmail.com",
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

<details><summary>Campos vistos no JSON</summary>

| Caminho | Tipo |
|---|---|
| `(raiz)` | object |
| `user` | object |
| `user.attributes` | object |
| `user.attributes.displayFiatExchangeIfAvailable` | string |
| `user.attributes.preferredFiatExchangeCurrency` | string |
| `user.blocked` | boolean |
| `user.blockedStatus` | string |
| `user.country` | string |
| `user.currencies` | array |
| `user.currentLevel` | number |
| `user.email` | string |
| `user.emailVerified` | boolean |
| `user.kycFunctions` | array |
| `user.kycStatus` | string |
| `user.kycVerified` | boolean |
| `user.locale` | string |
| `user.mfaStatus` | string |
| `user.newUser` | boolean |
| `user.oneTimeTokenLogin` | boolean |
| `user.phoneNumberVerified` | boolean |
| `user.principalVerified` | boolean |
| `user.responseStatus` | string |
| `user.userSettings` | object |
| `user.userSettings.noOfLogin` | string |
| `user.userUid` | string |

</details>

### `PUT /rest/user-game-reward/mark-all-as-read`

- **Status:** 200
- **Tempo:** 500–500 ms
- **Chamado 1×**

**Cabeçalhos do pedido (reais):**

```http
Accept: application/json, text/plain, */*
Content-Type: application/json
```

**Corpo do pedido** (2 B):

```json
{}
```

**Corpo da resposta:** vazio.

### `WEBSOCKET wss://eu.novacloud.one/ws`

- **Status:** connect
- **Chamado 4×**

**Corpo do pedido:** vazio.

**Corpo da resposta:** vazio.

### `WS-MESSAGE wss://eu.novacloud.one/ws`

- **Status:** —
- **Chamado 31×**

**Corpo do pedido:** vazio.

**Corpo da resposta** (64 B):

```
CONNECTED
version:1.2
heart-beat:10000,10000
user-name:259722

 
```

## Eventos de fluxo contínuo (WebSocket / SSE)

- `wss://eu.novacloud.one/ws` — `ws-message`: `CONNECTED
version:1.2
heart-beat:10000,10000
user-name:259722

 `
- `wss://eu.novacloud.one/ws` — `ws-message`: `CONNECTED
version:1.2
heart-beat:10000,10000
user-name:259722

 `
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `CONNECTED
version:1.2
heart-beat:10000,10000
user-name:259722

 `
- `wss://api-a-c7818b61-600.sptpub.com/api/v1/ws_new?brand_id=2384090534298923008&lang=pt` — `ws-message`: `{"action":"handshake_success","payload":{"player_id":2744127282913259524}}`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `CONNECTED
version:1.2
heart-beat:10000,10000
user-name:259722

 `
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`
- `wss://eu.novacloud.one/ws` — `ws-message`: `
`

## Lacunas desta sessão

Rotas do inventário (`API_INVENTORY.md`) que **não** apareceram nesta captura:

- `GET /rest/bonus/cancel/offer/all`
- `GET /rest/bonus/cancel/offer/{offerId}`
- `GET /rest/bonus/cancel/{userBonusId}`
- `GET /rest/bonus/casino-games/{bonusId}`
- `GET /rest/bonus/claim/{offerId}`
- `GET /rest/bonus/list`
- `GET /rest/casino/category/{id}`
- `GET /rest/casino/game/{gameId}/seo/{locale}`
- `GET /rest/casino/jackpots`
- `GET /rest/casino/launch-demo/{gameId}/{locale}/{mobile}`
- `GET /rest/casino/launch/{gameId}/{currencyCode}/{mobile}/{locale}`
- `GET /rest/casino/lite/lobby`
- `GET /rest/casino/lite/lobby-dto`
- `GET /rest/casino/lobby`
- `GET /rest/casino/lobby-dto`
- `GET /rest/casino/seo/{locale}`
- `GET /rest/casino/v2/lobby`
- `GET /rest/casino/v2/lobby-dto`
- `GET /rest/communication/marketing/email/subscribe`
- `GET /rest/communication/marketing/email/unsubscribe`
- `GET /rest/communication/marketing/sms/subscribe`
- `GET /rest/communication/marketing/sms/unsubscribe`
- `GET /rest/i18n/locales`
- `GET /rest/maintenance`
- `GET /rest/messages/mark/all-read`
- `GET /rest/messages/mark/read/{messageId}`
- `GET /rest/notifications`
- `GET /rest/notifications/key`
- `GET /rest/notifications/subscribing`
- `GET /rest/onramper/launch/{currencyCode}`
- `GET /rest/payments/withdraw/cancel/{paymentId}`
- `GET /rest/payments/withdraw/context/...`
- `GET /rest/payments/withdraw/context/{provider}/{method}/{currencyCode}`
- `GET /rest/poker/launch`
- `GET /rest/poker/playercount`
- `GET /rest/properties`
- `GET /rest/properties/country`
- `GET /rest/properties/manifest`
- `GET /rest/racebook/latrobet/launch-anonymous/{locale}`
- `GET /rest/racebook/latrobet/launch/{currency}/{locale}`
- `GET /rest/settings`
- `GET /rest/sitemap`
- `GET /rest/sitemap/{page}`
- `GET /rest/sportsbook/betby/launch-anonymous`
- `GET /rest/sportsbook/saba/launch-anonymous/{locale}`
- `GET /rest/sportsbook/saba/launch/{currency}/{locale}`
- `GET /rest/sportsbook/song88/launch-anonymous/{currency}/{locale}`
- `GET /rest/sportsbook/song88/launch/{currency}/{locale}`
- `GET /rest/sportsbook/ultraplay/launch-anonymous/{locale}`
- `GET /rest/sportsbook/ultraplay/launch/{currency}/{locale}`
- `GET /rest/store/bundle/all`
- `GET /rest/store/bundle/bonus`
- `GET /rest/store/bundle/bonus/claim/{bundleId}`
- `GET /rest/store/bundle/id/{bundleId}`
- `GET /rest/token`
- `GET /rest/token/all/clear`
- `GET /rest/token/count`
- `GET /rest/token/token/delete/{id}`
- `GET /rest/token/token/{id}`
- `GET /rest/translations/{locale}`
- `GET /rest/up`
- `GET /rest/user`
- `GET /rest/user/account-balances`
- `GET /rest/user/affiliate/{tracker}`
- `GET /rest/user/appcontext`
- `GET /rest/user/appcontext/plain`
- `GET /rest/user/cashback/next-upcoming`
- `GET /rest/user/glife/one-time-token`
- `GET /rest/user/kyc-started`
- `GET /rest/user/logout`
- `GET /rest/user/me`
- `GET /rest/user/password/policy`
- `GET /rest/user/profile-visibility`
- `GET /rest/user/public-profile/{userUid}`
- `GET /rest/user/public-upcoming-cashbacks`
- `GET /rest/user/recover-password/email/{email}`
- `GET /rest/user/recover-password/sms/{phone}`
- `GET /rest/user/referral/{invitation}`
- `GET /rest/user/referrals`
- `GET /rest/user/referrals/max-invitation`
- `GET /rest/user/settings`
- `GET /rest/user/sso/one-tap/nonce`
- `GET /rest/user/sso/{idp}/login`
- `GET /rest/user/upcoming-cashback-time`
- `GET /rest/user/user-journey`
- `GET /rest/user/verify/{userUid}/{code}/{link}`
- `GET /rest/{modelo}`
- `POST /rest/messages/deliver`
- `POST /rest/notifications/subscribe`
- `POST /rest/notifications/unsubscribe`
- `POST /rest/payments/deposit/perform/{paymentId}`
- `POST /rest/payments/voucher/redeem/{code}`
- `POST /rest/payments/withdraw/{provider}`
- `POST /rest/store/bundle/buy/{bundleId}`
- `POST /rest/transaction/transfer-to-player`
- `POST /rest/user-game-reward/claim/{userGameRewardId}`
- `POST /rest/user/authenticate/glife`
- `POST /rest/user/authenticate/glife/deferred`
- `POST /rest/user/authenticate/glife/one-time-token`
- `POST /rest/user/authenticate/mayaminiapp`
- `POST /rest/user/authenticate/sso`
- `POST /rest/user/authenticate/token`
- `POST /rest/user/cashback/claim/{configId}`
- `POST /rest/user/create-account`
- `POST /rest/user/locale/{locale}`
- `POST /rest/user/mfa/enable`
- `POST /rest/user/mfa/verify`
- `POST /rest/user/password/reset`
- `POST /rest/user/password/validate`
- `POST /rest/user/refresh`
- `POST /rest/user/request-principal-verification`
- `POST /rest/user/test-widget-authentication`
- `POST /rest/user/update-attributes`
- `POST /rest/user/update-settings`
- `POST /rest/user/zendesk/jwt`
- `PUT /rest/user-game-reward/mark-as-read/{userGameRewardId}`
- `PUT /rest/user/profile-visibility`
- `PUT /rest/user/settings/{key}/{value}`
