import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const endpoints = JSON.parse(fs.readFileSync(path.join(ROOT, "build/endpoints.json"), "utf8"));
const proto = fs.readFileSync(path.join(ROOT, "app/src/http/protocol.ts"), "utf8");

const settingsBlock = /export interface Settings \{([\s\S]*?)\n\}/.exec(proto)?.[1] ?? "";
const settingsKeys = [...settingsBlock.matchAll(/^\s{4}([A-Za-z0-9_]+)\?:/gm)].map((m) => m[1]);

const groups = {};
for (const e of endpoints) (groups[e.controller] ||= []).push(e);

const clean = (s) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const short = (s, n = 90) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

const lines = [];
const P = (s = "") => lines.push(s);

P("# Inventário do backend — Betpanda / Nano");
P("");
P("Extraído do front-end recuperado (`bp-recovery/app/src`). Tudo aqui é o contrato que o front espera; o servidor não foi analisado porque só o código do cliente foi recuperado.");
P("");
P("Fonte principal: `src/http/protocol.ts` (cliente REST gerado) + `src/http/HttpService.ts` + `src/settings/SettingsService.ts` + `src/load.tsx` + `src/index.tsx`.");
P("");
P(`- **${endpoints.length} rotas REST** em **${Object.keys(groups).length} controllers**.`);
P("- 1 endpoint de stream em tempo real (SSE).");
P("- CMS: Strapi (padrão) ou Contentful.");
P("- Sem WebSocket no código.");
P("");

P("## 1. Como o app carrega (ordem de boot)");
P("");
P("1. Lê `/config/config.json` (`baseUrl`, `overrideStrapiUrl`, `fliptUrl`, `fliptEnvironment`). Sem arquivo: `https://<host>/rest`.");
P("2. `GET /rest/settings` → configuração do operador. 503 com header `x-maintenance-reason: scheduled` manda para `/maintenance`.");
P("3. Lê locales: Strapi `/i18n/locales` **ou** Contentful. Depois `GET /rest/translations/{locale}`.");
P("4. Aplica CSS: `settings.cssOverrideUrl` e `settings.menu.settings.iconPack`; injeta o que vier em `settings.customScripts` (`script:`, `css:`, `font:`, `appModeLogo:`, `appModeTitle:`).");
P("5. Inicia Flipt (feature flags), FingerprintJS, Facebook SDK, reCaptcha, widgets.");
P("6. Restaura sessão (cookie de refresh ou SESSION) e monta o React.");
P("");

P("## 2. Base URL, autenticação e transporte");
P("");
P("- Base: `config.baseUrl`, normalmente `https://<host>/rest`. Todas as rotas abaixo são relativas a ela.");
P("- `Authorization: Bearer <jwt>` quando há token. `withCredentials: true` (cookies).");
P("- Login: `POST /rest/user/authenticate` → `{ accessToken, user }`. O refresh vem em cookie.");
P("- Refresh: `POST /rest/user/refresh` → `{ accessToken }`. Um 401 em rota do player dispara refresh e repete a chamada 1 vez.");
P("- Se o refresh falhar, limpa o JWT e vai para `/app` (ou recarrega). Exceções silenciosas: `/user/account-balances-and-bonuses` e `/user/zendesk/jwt`.");
P("- Modo `sessionAuth` (cookie HttpOnly): 401 é terminal, não tenta refresh.");
P("- `GET /rest/settings` devolve o header `x-site-name-id`, usado para multi-site.");
P("- Content-Type: `application/json`.");
P("");

P("## 3. Rotas REST por controller");
P("");
for (const ctrl of Object.keys(groups).sort()) {
  P(`### ${ctrl}`);
  P("");
  P("| Método | Rota | Função no front | Parâmetros | Retorno |");
  P("|---|---|---|---|---|");
  for (const e of groups[ctrl]) {
    const route = e.path.replace(/\$\{(\w+)\}/g, ":$1");
    P(`| ${e.http} | ${clean(route)} | ${e.fn} | ${clean(short(e.params))} | ${clean(short(e.returns, 95))} |`);
  }
  P("");
}

P("## 4. Stream em tempo real");
P("");
P("- `GET /rest/user-game-reward/stream` — SSE (`text/event-stream`).");
P("  - Evento: `rewards-changed`. O front então reconsulta `POST /rest/user-game-reward/list`.");
  P("  - Autentica com Bearer (ou cookie). Tem heartbeat em comentário (`:`).");
P("- Não há WebSocket no código.");
P("");

P("## 5. CMS e conteúdo");
P("");
P("### Strapi (se `strapiApiUrl` / `overrideStrapiUrl` existir)");
P("");
P("- Base: `settings.strapiApiUrl` (aqui `/cms`).");
P("- `GET /{modelo}?populate=deep&locale={locale}` e `?filters[nameId][$eq]=...`.");
P("- `GET /i18n/locales`.");
P("- Modelos usados (`src/contenful/types.ts`): landing-page, casino-page, poker-page, info-page, footer, global, profile-page, popup-app-install, popup-notification, popup-manager, sports-page, side-menu-content, promo-page, user-level, news-article, news-page-banner, onboarding-page, app-landing-page, referrals-banner, not-found-page, casino-pages.");
P("");
P("### Contentful (alternativa)");
P("");
P("- Space e token vêm de `contenfulSpaceId` e `contentfulAccessToken`.");
P("- Os mesmos modelos de conteúdo acima.");
P("");

P("## 6. Traduções");
P("");
P("- `GET /rest/translations/{locale}` (i18next-http-backend, cross-domain).");
P("- Fallback: locale padrão do CMS.");
P("");

P("## 7. Configuração do operador (`GET /rest/settings`)");
P("");
P(`A interface tem **${settingsKeys.length} campos**. Principais grupos:`);
P("");
P("- **Produtos**: `casinoEnabled`, `sportsbookEnabled`, `pokerEnabled`, `originalsEnabled`, `racingEnabled`, `vouchersEnabled`, `bonusEnabled`.");
P("- **Sportsbook**: `sportsbookProvider` (BETBY, SABA, SONG88, ULTRAPLAY), `sportsbookConfig.providers[].pathname`.");
P("- **Pagamentos**: `currencies[]`, `transferLimits[]`, `onramperCurrencies`, `forceWithdrawCurrency`, `useStoreInsteadOfDeposit`, `displayFiatExchangeByDefault`.");
P("- **Conta/KYC**: `kyc*` (10 flags), `requiredUserAttributes`, `mfaEnabled`, `requireEmailVerifiedForPasswordReset`, `requirePhoneVerifiedForPasswordReset`, `termsVersion`, `minimumAge`, `showUserLevel`.");
P("- **Auth**: `sessionAuth`, `tokenLoginEnabled`, `emailSignupAvailable`, `phoneSignupAvailable`, `loginThrottleEnabled`, `maxLoginCount`, `loginRequestInterval`, `loginRequestCoolDown`, `loginRedirectUrl`.");
P("- **PWA**: `pwaEnabled`, `pwaEnabledAndroid`, `pwaEnabledIOS`, `pwaEnabledWindows`, `clientManifest`, `appInstallButtonsEnabled`, `appNativePromptEnabled`, `appPopupEnabled`.");
P("- **Tracking**: `googleAnalyticsId`, `facebookAppId`, `useAmplitude`, `amplitudeApiKey`, `thirdPartyTrackingParams`, `acquisitionScript`.");
P("- **Tema**: `title`, `operatorName`, `operatorIconUrl`, `cssOverrideUrl`, `customScripts`, `menu`, `languageOrder`, `currencyOrder`, `canonicalBaseUrl`.");
P("- **Suporte**: `zendeskEnabled`, `zendeskKeyId`, `zendeskWidgetKey`, `freshChatEnabled`, `freshChatHost`, `freshChatWidgetSiteId`, `freshChatWidgetToken`.");
P("- **Segurança**: `reCaptchaSettings{enabled,siteKey,actions}`, `googleOneTapSettings`, `fingerprintEnabled`, `fingerprintDomain`, `fingerprintPublicKey`.");
P("- **Outros**: `widgets[]` (`nameId`, `scriptUrl`, `variableName`), `blinkLobbyUrl`, `contenfulSpaceId`, `contentfulAccessToken`, `strapiApiUrl`, `countryBlockEnabled`, `ndrpBlockingCategories`, `pushNotificationsEnabled`.");
P("");
P("### Todos os campos");
P("");
P("```");
const cols = 3;
for (let i = 0; i < settingsKeys.length; i += cols) {
  P(settingsKeys.slice(i, i + cols).map((k) => k.padEnd(34)).join(""));
}
P("```");
P("");

P("## 8. Integrações e serviços de terceiros");
P("");
P("| Integração | Como é usada | Chaves/config |");
P("|---|---|---|");
const integ = [
  ["Betby (sportsbook)", "SDK `bt-renderer` em iframe; recebe token e `proxyUrl` (`apiUrl`). Eventos onLogin/onRegister/onRecharge/onRouteChange.", "`sportsbookProvider=BETBY`, `config.brand_id`, `themeName`, `token`"],
  ["Saba / Song88 / Ultraplay", "Redireciona para URL de launch devolvida pelo backend.", "`sportsbookProvider`"],
  ["Latrobet (racebook)", "Launch anônimo e logado.", "`racingEnabled`"],
  ["Poker (Glife)", "Launch com token, contagem de jogadores, iframe embedded.", "`pokerEnabled`, `startPokerOnOpen`"],
  ["Aggregator de casino", "`launch` e `launch-demo` devolvem `url`; Blink lobby.", "`casinoEnabled`, `blinkLobbyUrl`"],
  ["PaymentIQ", "Cashier embutido (`paymentiq-cashier-bootstrapper`) para depósito/saque.", "provider `paymentiq` em `/payments/*`"],
  ["Outros PSPs", "Providers do front: coinpayments, simbet, gbl, voucher, nowpayments, agent, test, glife, mayaminiapp.", "`/rest/payments/methods`"],
  ["Onramper", "Compra de cripto; URL de launch.", "`onramperCurrencies`"],
  ["Strapi", "CMS headless.", "`strapiApiUrl`"],
  ["Contentful", "CMS alternativo.", "`contenfulSpaceId`, `contentfulAccessToken`"],
  ["Flipt", "Feature flags por snapshot.", "`fliptUrl`, `fliptEnvironment`, namespace `default`"],
  ["FingerprintJS Pro", "Anti-fraude no login/registro.", "`fingerprintDomain`, `fingerprintPublicKey`"],
  ["reCaptcha v3", "Login, registro, reset, verificação.", "`reCaptchaSettings`"],
  ["Google One Tap / SSO", "Nonce, lista de IdPs, login SSO.", "`googleOneTapSettings`"],
  ["Facebook SDK", "Login social.", "`facebookAppId`"],
  ["Zendesk", "Chat com JWT emitido pelo backend.", "`zendeskEnabled`, `zendeskWidgetKey`"],
  ["Freshchat", "Chat alternativo.", "`freshChat*`"],
  ["Amplitude", "Analytics de login/eventos.", "`useAmplitude`, `amplitudeApiKey`"],
  ["GTM / pixels", "Scripts e parâmetros de afiliado em cookie `ext_*`.", "`googleAnalyticsId`, `thirdPartyTrackingParams`, `customScripts`"],
  ["Web Push", "VAPID: `GET /notifications/key`, subscribe/unsubscribe.", "`pushNotificationsEnabled`"],
  ["Metamap", "KYC.", "env `NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL`"],
  ["Mati", "Verificação de identidade.", "`matiEnabled`, `matiClientId`"],
  ["Maya Mini App", "Login e pagamentos dentro do app Maya.", "`/user/authenticate/mayaminiapp`"],
  ["CloudWatch RUM", "Telemetria no boot.", "embutido"],
  ["Service worker", "Registrado em produção (`sw.js?v=buildId`) para push/offline.", "`SW_BUILD_ID`"],
];
for (const [a, b, c] of integ) P(`| ${a} | ${b} | ${c} |`);
P("");

P("## 9. Pagamentos — modelo esperado");
P("");
P("- `GET /payments/methods` → mapa `moeda → PaymentMethod[]` (`code`, `provider`, `depositEnabled`, `withdrawEnabled`, `networks[]`, limites, KYC).");
P("- Depósito: `GET /payments/deposit/context/{provider}/{method}/{currency}` → formulário; `POST /payments/deposit/perform/{paymentId}`; `POST /payments/payment-dialog/{provider}` para PSP com iframe.");
P("- Saque: `GET /payments/withdraw/context/...`; `POST /payments/withdraw/{provider}`; `GET /payments/withdraw/cancel/{paymentId}`.");
P("- Voucher: `POST /payments/voucher/redeem/{code}`.");
P("- Lista: `POST /payments/list-projections`; transferência entre jogadores: `POST /transaction/transfer-to-player`.");
P("- Estados: `PaymentStatus` (INITIATED, PENDING, SETTLING, COMPLETED, FAILED, CANCELED, RESOLVED...), `PaymentResultCode`, `WithdrawPermitted`.");
P("- `LaunchBetbyResponse` e `LaunchUrl` mostram que o backend também checa bônus ativo e KYC antes do launch.");
P("");

P("## 10. Enums principais (contrato de valores)");
P("");
const enums = [
  ["Product", "POKER, CASINO, SPORTSBOOK, PAYMENT, RACING, MAYAMINIAPP, GLIFE"],
  ["SportsbookProvider", "BETBY, SABA, SONG88, ULTRAPLAY"],
  ["PaymentType", "DEPOSIT, WITHDRAWAL, AUTH, BONUS, CORRECTION"],
  ["PaymentStatus", "INITIATED, PENDING, SETTLING, FAILED, FAILED_PERMANENTLY, COMPLETED, DECLINED, CANCELED, RESOLVED, PLACEHOLDER"],
  ["PaymentResultCode", "OK, DECLINED (17 variantes: bônus ativo, KYC, limite, conta bloqueada...), ERROR"],
  ["WithdrawPermitted", "YES, AMOUNT_TOO_SMALL, BONUS_ACTIVE, KYC_REQUIRED, DEPOSITS_WAITING_TO_CLEAR, REJECTED_*"],
  ["RewardType", "freespins, cash, freebet"],
  ["RewardStatus", "NEW, CLAIMED"],
  ["UserBonusStatus", "RUNNING, COMPLETED, CANCELED, EXPIRED, BUSTED"],
  ["UserMessageType", "REWARD_RECEIVED, DEPOSIT_COMPLETE, WITHDRAW_*, BONUS_*, BET_*, LEVEL_UP..."],
  ["UserMessageCategory", "GENERIC, REWARD, BONUS, PAYMENT, GAME"],
  ["RegistrationStatus", "SUCCESS, EMAIL_EXIST, SCREEN_NAME_EXIST, PHONE_EXIST, INVALID_DATA, BLOCKED_COUNTRY, UNDER_AGE, DENIED..."],
  ["MultiFactorAuthProvider", "OTP, EMAIL, SMS"],
  ["NdrpCategory", "GEL, GOVERNMENT, LICENSEE"],
];
P("| Enum | Valores |");
P("|---|---|");
for (const [a, b] of enums) P(`| ${a} | ${b} |`);
P("");

P("## 11. Variáveis de ambiente do front");
P("");
P("| Variável | Uso |");
P("|---|---|");
const envs = [
  ["NANO_PLAYER_FRONTEND_STRAPI_URL", "Força a URL do Strapi"],
  ["NANO_PLAYER_FRONTEND_CSS_URL", "Força o CSS override"],
  ["NANO_PLAYER_FRONTEND_FLIPT_URL", "URL do Flipt"],
  ["NANO_PLAYER_FRONTEND_FLIPT_ENVIRONMENT", "Environment do Flipt"],
  ["NANO_PLAYER_FRONTEND_ROUTES", "Rotas extras em runtime (JSON)"],
  ["NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL", "Script do Metamap"],
  ["SW_BUILD_ID", "Versão do service worker"],
  ["BASE_URL", "Base do build (Vite)"],
];
for (const [a, b] of envs) P(`| ${a} | ${b} |`);
P("");

P("## 12. Estado no navegador");
P("");
P("**Cookies**: `activeLocale`, `ext_{param}` (afiliado, 4 dias), cookie de refresh (HttpOnly), cookie de sessão (modo SESSION).");
P("");
P("**localStorage**: `config.json`, `strapiApiUrlOverride`, `contentful_environment`, `css_override`, `featureFlags`, `auditflag`, `token`, `salt`, `userId`, `countryCode`, `skipGeoIpCheck`, `lastProductUsed`, `lastCurrency`, `lastSelectedCurrency`, `menustate`, `LAST_VISITED_ROUTE`, `previousPath`, `readCCNote`, `hideSmallAmounts`, `notificationKey`, `offersSeen`, `appinstalled`, `loadPoker`, `disableCredentials`, `disableToasts`, `tokenRefId`, `legendz-redirect-modal`.");
P("");

P("## 13. Lacunas deste inventário");
P("");
P("- Corpo exato das respostas: só os tipos TypeScript. O backend define os campos opcionais.");
P("- Regras de negócio (bônus, turnover, limites) ficam no servidor; o front só exibe.");
P("- Rotas de admin/listagem que o front não chama continuam na lista, porque existem no cliente gerado.");
P("- Betby e PSPs têm APIs próprias que o backend proxya; não aparecem aqui.");
P("- Nada foi testado contra o backend real: CORS bloqueia e o snapshot local é parcial.");
P("");

const out = path.join(ROOT, "API_INVENTORY.md");
fs.writeFileSync(out, lines.join("\n"));
console.log("OK", out, lines.length, "linhas,", endpoints.length, "rotas,", settingsKeys.length, "settings");
