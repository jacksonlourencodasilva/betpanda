# Inventário do backend — Betpanda / Nano

Extraído do front-end recuperado (`bp-recovery/app/src`). Tudo aqui é o contrato que o front espera; o servidor não foi analisado porque só o código do cliente foi recuperado.

Fonte principal: `src/http/protocol.ts` (cliente REST gerado) + `src/http/HttpService.ts` + `src/settings/SettingsService.ts` + `src/load.tsx` + `src/index.tsx`.

- **146 rotas REST** em **29 controllers**.
- 1 endpoint de stream em tempo real (SSE).
- CMS: Strapi (padrão) ou Contentful.
- Sem WebSocket no código.

## 1. Como o app carrega (ordem de boot)

1. Lê `/config/config.json` (`baseUrl`, `overrideStrapiUrl`, `fliptUrl`, `fliptEnvironment`). Sem arquivo: `https://<host>/rest`.
2. `GET /rest/settings` → configuração do operador. 503 com header `x-maintenance-reason: scheduled` manda para `/maintenance`.
3. Lê locales: Strapi `/i18n/locales` **ou** Contentful. Depois `GET /rest/translations/{locale}`.
4. Aplica CSS: `settings.cssOverrideUrl` e `settings.menu.settings.iconPack`; injeta o que vier em `settings.customScripts` (`script:`, `css:`, `font:`, `appModeLogo:`, `appModeTitle:`).
5. Inicia Flipt (feature flags), FingerprintJS, Facebook SDK, reCaptcha, widgets.
6. Restaura sessão (cookie de refresh ou SESSION) e monta o React.

## 2. Base URL, autenticação e transporte

- Base: `config.baseUrl`, normalmente `https://<host>/rest`. Todas as rotas abaixo são relativas a ela.
- `Authorization: Bearer <jwt>` quando há token. `withCredentials: true` (cookies).
- Login: `POST /rest/user/authenticate` → `{ accessToken, user }`. O refresh vem em cookie.
- Refresh: `POST /rest/user/refresh` → `{ accessToken }`. Um 401 em rota do player dispara refresh e repete a chamada 1 vez.
- Se o refresh falhar, limpa o JWT e vai para `/app` (ou recarrega). Exceções silenciosas: `/user/account-balances-and-bonuses` e `/user/zendesk/jwt`.
- Modo `sessionAuth` (cookie HttpOnly): 401 é terminal, não tenta refresh.
- `GET /rest/settings` devolve o header `x-site-name-id`, usado para multi-site.
- Content-Type: `application/json`.

## 3. Rotas REST por controller

### BetbyController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/sportsbook/betby/launch-anonymous | createAnonymousSportsbookLaunchSettings |  | LaunchBetbyResponse |
| GET | /rest/sportsbook/betby/launch/{currency}/{locale} | createSportsbookLaunchSettings | currency: string, locale: string | LaunchBetbyResponse |

### BundleController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/store/bundle/all | getAllActiveBundles |  | ListBundlesResponse |
| GET | /rest/store/bundle/bonus | getAvailableBonusBundlesForUser |  | ListBundlesResponse |
| GET | /rest/store/bundle/bonus/claim/{bundleId} | claimBonusBundlesForUser | bundleId: number | void |
| POST | /rest/store/bundle/buy/{bundleId} | buyBundle | bundleId: number, request: BuyBundleRequest | PaymentDialog |
| GET | /rest/store/bundle/id/{bundleId} | getBundle | bundleId: number | Bundle |

### CashbackController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/user/cashback/claim/{configId} | claim | configId: number | ClaimResult |
| GET | /rest/user/cashback/next-upcoming | getNextUpcoming |  | UpcomingCashback[] |

### CasinoController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/casino/category/{id} | getCategory | id: number | CasinoLobbyCategory |
| GET | /rest/casino/game/{gameId}/seo/{locale} | getCasinoGameSeo | gameId: number, locale: string | CasinoGameLocaleSeo |
| GET | /rest/casino/jackpots | getJackpots |  | JackpotList |
| GET | /rest/casino/launch-demo/{gameId}/{locale}/{mobile} | launchGameInDemoMode | gameId: number, locale: string, mobile: boolean | LaunchCasinoGameResponse |
| GET | /rest/casino/launch/{gameId}/{currencyCode}/{mobile}/{locale} | launchGame | gameId: number, currencyCode: string, mobile: boolean, locale: string, queryParams?: { ig… | LaunchCasinoGameResponse |
| GET | /rest/casino/lite/lobby | getCasinoLobbyLite |  | string |
| GET | /rest/casino/lite/lobby-dto | getCasinoLobbyDtoLite |  | CasinoSortedLobby |
| GET | /rest/casino/lobby | getCasinoLobby |  | string |
| GET | /rest/casino/lobby-dto | getCasinoLobbyDto |  | CasinoLobby |
| GET | /rest/casino/seo/{locale} | getCasinoAdminSeo | locale: string | CasinoAdminLocaleSeo |
| GET | /rest/casino/v2/lobby | getCasinoLobbyV2 |  | string |
| GET | /rest/casino/v2/lobby-dto | getCasinoLobbyDtoV2 |  | CasinoSortedLobby |
| GET | /rest/casino/v2/studio-games | getStudioGames | queryParams: { name: string; } | CasinoStudioGames |

### ConfigController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/properties | getClientConfig |  | ClientApplicationConfig |
| GET | /rest/properties/country | getCountryInfo |  | CountryInfo |
| GET | /rest/properties/manifest | getManifest |  | string |

### MaintenanceController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/maintenance | getMaintenanceWindows |  | MaintenanceAndServerTime |

### MessageController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/messages/deliver | deliverUserMessages |  | ListUserMessageResponse |
| POST | /rest/messages/list | getUserMessageList | listRequest: ListUserMessageRequest | ListMinimalUserMessageProjectionResponse |
| GET | /rest/messages/mark/all-read | markAllMessagesRead |  | void |
| GET | /rest/messages/mark/read/{messageId} | markMessageRead | messageId: number | void |
| GET | /rest/messages/{messageId} | getMessageAndMarkAsRead | messageId: number | UserMessage |

### NotificationController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/notifications | root$GET$rest_notifications |  | string |
| GET | /rest/notifications/key | getPublicKey |  | string |
| POST | /rest/notifications/subscribe | subscribe | subscription: PushSubscription | void |
| GET | /rest/notifications/subscribing | isSubscribing | queryParams: { endpoint: string; } | boolean |
| POST | /rest/notifications/unsubscribe | unsubscribe | subscription: PushSubscription | void |

### OnramperController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/onramper/launch/{currencyCode} | getLaunchUrl | currencyCode: string | OnramperLaunchResponse |

### PaymentsController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/payments/deposit/context/{provider}/{method}/{currencyCode} | getDepositContext | provider: string, method: string, currencyCode: string | DepositContext |
| POST | /rest/payments/deposit/perform/{paymentId} | performDeposit | paymentId: number, customerInfo: CustomerInfo | DepositResult |
| POST | /rest/payments/list-projections | listProjections | listSessionUserPaymentsRequest: ListSessionUserPaymentsRequest | GenericUnPagedListResponse<PaymentMediumProjection> |
| GET | /rest/payments/methods | getPaymentMethods |  | { [index: string]: PaymentMethod[] } |
| POST | /rest/payments/payment-dialog/{provider} | getDepositDialog | provider: string, order: PlayerOrder | PaymentDialog |
| POST | /rest/payments/voucher/redeem/{code} | redeemVoucher | code: string | VoucherRedemptionResult |
| GET | /rest/payments/withdraw/cancel/{paymentId} | cancelWithdraw | paymentId: number | UpdatePaymentResponse |
| GET | /rest/payments/withdraw/context/{provider}/{method}/{currencyCode} | getWithdrawContext | provider: string, method: string, currencyCode: string | WithdrawContext |
| POST | /rest/payments/withdraw/{provider} | requestWithdraw | provider: string, order: PlayerOrder | RequestWithdrawResponse |

### PlayerTransactionController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/transaction/list | listTransactions | trans: PlayerTransactionsRequest | PlayerTransactionsResponse |
| POST | /rest/transaction/transfer-to-player | transferToPlayer | request: PlayerToPlayerTransferRequest | void |

### PokerController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/poker/launch | createPokerToken | queryParams?: { currency?: string; } | LaunchUrl |
| GET | /rest/poker/playercount | getPokerPlayerCount |  | PokerPlayerCount |

### RacebookController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/racebook/latrobet/launch-anonymous/{locale} | createAnonymousSportsbookUrl$GET$rest_racebook_latrobet_launchanonymous_locale | locale: string | LaunchUrl |
| GET | /rest/racebook/latrobet/launch/{currency}/{locale} | createSportsbookToken$GET$rest_racebook_latrobet_launch_currency_locale | currency: string, locale: string | LaunchUrl |

### RefreshController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/user/refresh | refresh |  | AccessTokenResponse |

### RewardStreamController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/user-game-reward/stream | stream |  | any |

### RootController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest | root$GET$rest |  | string |
| GET | /rest/css | getCssOverride |  | string |
| GET | /rest/error | writeErrorToLog |  | void |
| GET | /rest/ping | simplePing |  | string |
| GET | /rest/settings | getSettings |  | Settings |
| GET | /rest/up | checkIfUp |  | void |

### SabaController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/sportsbook/saba/launch-anonymous/{locale} | createAnonymousSportsbookUrl$GET$rest_sportsbook_saba_launchanonymous_locale | locale: string, queryParams?: { platform?: SabaPlatform; } | LaunchUrl |
| GET | /rest/sportsbook/saba/launch/{currency}/{locale} | createSportsbookUrl | currency: string, locale: string, queryParams?: { platform?: SabaPlatform; } | LaunchUrl |

### SessionController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| HEAD | /rest/session/ping | ping |  | void |

### SiteMapController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/sitemap | getSiteMap |  | SiteMapIndex |
| GET | /rest/sitemap/{page} | getSiteMapPage | page: number | SiteMap |

### Song88Controller

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/sportsbook/song88/launch-anonymous/{currency}/{locale} | createAnonymousSportsbookUrl$GET$rest_sportsbook_song88_launchanonymous_currency_locale | currency: string, locale: string | LaunchUrl |
| GET | /rest/sportsbook/song88/launch/{currency}/{locale} | createSportsbookToken$GET$rest_sportsbook_song88_launch_currency_locale | currency: string, locale: string | LaunchUrl |

### SsoUserController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/user/authenticate/sso | loginWithIdp | ssoLoginRequest: SSOLoginRequest | any |
| GET | /rest/user/sso/list | ssoList |  | IdpLoginParameters[] |
| GET | /rest/user/sso/one-tap/nonce | googleOneTapNonce |  | GoogleOneTapNonce |
| GET | /rest/user/sso/{idp}/login | preSsoLogin | idp: LoginType | any |

### SubscriptionController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/communication/marketing/email/subscribe | subscribeEmailMarketing | queryParams: { endpoint: string; hash: number; } | void |
| GET | /rest/communication/marketing/email/unsubscribe | unsubscribeEmailMarketing | queryParams: { endpoint: string; hash: number; } | string |
| GET | /rest/communication/marketing/sms/subscribe | subscribeSmsMarketing | queryParams: { endpoint: string; hash: number; } | void |
| GET | /rest/communication/marketing/sms/unsubscribe | unsubscribeSmsMarketing | queryParams: { endpoint: string; hash: number; } | void |

### TokenController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/token | root$GET$rest_token |  | string |
| GET | /rest/token/all | getAllTokens | queryParams?: { includeExpired?: boolean; } | AuthToken[] |
| GET | /rest/token/all/clear | clearAllTokens |  | void |
| GET | /rest/token/count | countAllTokens |  | number |
| GET | /rest/token/token/delete/{id} | deleteToken | id: number | void |
| GET | /rest/token/token/{id} | getTokenByRefId | id: number | AuthToken |

### TranslationsController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/translations/{locale} | getTranslations | locale: string | any |

### UltraplayController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/sportsbook/ultraplay/launch-anonymous/{locale} | createAnonymousSportsbookUrl$GET$rest_sportsbook_ultraplay_launchanonymous_locale | locale: string, queryParams?: { mobile?: boolean; } | LaunchUrl |
| GET | /rest/sportsbook/ultraplay/launch/{currency}/{locale} | createSportsbookToken$GET$rest_sportsbook_ultraplay_launch_currency_locale | currency: string, locale: string, queryParams?: { mobile?: boolean; } | LaunchUrl |

### UserBonusController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/bonus/active | listActiveBonuses |  | UserBonusView[] |
| GET | /rest/bonus/cancel/offer/all | cancelAllBonusOffers |  | void |
| GET | /rest/bonus/cancel/offer/{offerId} | cancelBonusOffer | offerId: number | void |
| GET | /rest/bonus/cancel/{userBonusId} | cancelBonus | userBonusId: number | void |
| GET | /rest/bonus/casino-games/{bonusId} | getIncludedGamesForBonus | bonusId: number | { [index: string]: number[] } |
| GET | /rest/bonus/claim/{offerId} | claimBonusOffer | offerId: number | UserBonusView |
| GET | /rest/bonus/info/sportsbook/{currency} | getSportsbookBonusInfo | currency: string | BonusSportsbookInfo |
| GET | /rest/bonus/list | listUserBonuses |  | UserBonusListResponse |
| GET | /rest/bonus/next-rewards/{currencyCode} | listNextDepositRewards | currencyCode: string | DepositRewardConfig[] |
| GET | /rest/bonus/next/{currencyCode} | listNextBonuses | currencyCode: string | BonusUpcomingOffer[] |
| GET | /rest/bonus/offers | listBonusOffers |  | BonusOffer[] |

### UserController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| GET | /rest/user | root$GET$rest_user |  | string |
| GET | /rest/user/account-balances | getUserBalances |  | AccountBalance[] |
| POST | /rest/user/account-balances-and-bonuses | getUserBalancesAndBonuses | requestDto: BalanceAndBonusRequest | BalanceAndBonus |
| GET | /rest/user/affiliate/{tracker} | affiliateTrackerClicked | tracker: string | void |
| GET | /rest/user/appcontext | getUserAppContext |  | AppContext |
| GET | /rest/user/appcontext/plain | getUserAppContextString |  | string |
| POST | /rest/user/authenticate | login | loginRequest: ManualLoginRequest | LoginResponse |
| POST | /rest/user/authenticate/glife | loginWithGlife | loginRequest: GLifeLoginRequest | UserInfo |
| POST | /rest/user/authenticate/glife/deferred | loginWithGlifeDeferred | loginRequest: GlifeDeferredSignupLoginRequest | UserInfo |
| POST | /rest/user/authenticate/glife/one-time-token | loginUsingGlifeOneTimeToken | loginRequest: TokenLoginRequest | UserInfo |
| POST | /rest/user/authenticate/mayaminiapp | loginWithMayaMiniApp | loginRequest: MayaMiniAppLoginRequest | UserInfo |
| POST | /rest/user/authenticate/token | loginWithToken | loginRequest: TokenLoginRequest | LoginResponse |
| POST | /rest/user/create-account | register | registration: RegistrationRequest | RegistrationResponse |
| GET | /rest/user/details | getUserInfo |  | UserInfo |
| GET | /rest/user/glife/one-time-token | createOneTimeAuthToken |  | OneTimeTokenResponse |
| GET | /rest/user/kyc-started | setKycStarted |  | void |
| GET | /rest/user/level | getUserLevel |  | UserLevelView |
| POST | /rest/user/locale/{locale} | setUserLanguage | locale: string | void |
| GET | /rest/user/logout | logout |  | void |
| GET | /rest/user/me | getCurrentUser |  | ResolvedUid |
| POST | /rest/user/mfa/enable | getMultiFactorAuthentication | request: MultiFactorAuthRequest | MultiFactorAuthResponse |
| POST | /rest/user/mfa/verify | verifyMultiFactorAuthentication | request: MultiFactorAuthRequest | void |
| GET | /rest/user/password/policy | getPasswordPolicy |  | PasswordPolicyDescriptor |
| POST | /rest/user/password/reset | resetPassword | request: ResetPasswordRequest | PasswordResetResponse |
| POST | /rest/user/password/validate | validatePassword | request: PasswordValidationRequest | PasswordValidationResponse |
| GET | /rest/user/profile-visibility | getProfileVisibility |  | ProfileVisibility |
| PUT | /rest/user/profile-visibility | updateProfileVisibility | visibility: ProfileVisibility | ProfileVisibility |
| GET | /rest/user/public-profile/{userUid} | getPlayerProfile | userUid: string, queryParams?: { periodDays?: number; previewMode?: boolean; } | PlayerProfile |
| GET | /rest/user/public-upcoming-cashbacks | getUpcomingCashback |  | NextUpcomingCashback[] |
| GET | /rest/user/recover-password/email/{email} | forgotPasswordByEmail | email: string | void |
| GET | /rest/user/recover-password/sms/{phone} | forgotPasswordBySms | phone: string | void |
| GET | /rest/user/referral/{invitation} | invitationTrackerClicked | invitation: string | void |
| GET | /rest/user/referrals | getDetailedInvitation |  | DetailedInvitation |
| GET | /rest/user/referrals/max-invitation | getInvitationMaxLimitPerUser |  | InvitationMaxLimit |
| POST | /rest/user/request-principal-verification | requestPrincipalVerification | request: RequestPrincipalVerification | void |
| GET | /rest/user/settings | getUserSettings |  | { [index: string]: string } |
| GET | /rest/user/settings/{key} | getUserSetting | key: string | string |
| PUT | /rest/user/settings/{key}/{value} | setUserSetting | key: string, value: string | void |
| POST | /rest/user/test-widget-authentication | testAuth | req: WidgetAuthRequest | WidgetAuthResponse |
| GET | /rest/user/upcoming-cashback-time | getUpcomingCashbackTime |  | NextUpcomingCashback[] |
| GET | /rest/user/upcoming-cashbacks | getUpcomingCashbackForUser |  | NextUpcomingCashback[] |
| POST | /rest/user/update-attributes | updateUserAttributes | attributes: { [index: string]: string } | UserInfo |
| POST | /rest/user/update-settings | updateUserSettings | userSettings: { [index: string]: string } | UserInfo |
| GET | /rest/user/user-journey | getUserJourney |  | UserJourneyAndAttributes |
| GET | /rest/user/verify/{userUid}/{code}/{link} | verifyChannelCode | userUid: string, code: string, link: boolean | any |
| GET | /rest/user/widget-authentication | authenticateWidgets | queryParams?: { currency?: string; nameId?: string; } | WidgetAuthentication[] |

### UserGameRewardRestController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/user-game-reward/claim/{userGameRewardId} | claimReward | userGameRewardId: number | void |
| POST | /rest/user-game-reward/list | list | listUserGameRewardRequest: ListUserGameRewardRequest | UserGameRewardQueryResult |
| PUT | /rest/user-game-reward/mark-all-as-read | markAllAsRead |  | void |
| PUT | /rest/user-game-reward/mark-as-read/{userGameRewardId} | markAsRead | userGameRewardId: number | void |

### ZendeskController

| Método | Rota | Função no front | Parâmetros | Retorno |
|---|---|---|---|---|
| POST | /rest/user/zendesk/jwt | issueJwt |  | ZendeskJwtResponse |

## 4. Stream em tempo real

- `GET /rest/user-game-reward/stream` — SSE (`text/event-stream`).
  - Evento: `rewards-changed`. O front então reconsulta `POST /rest/user-game-reward/list`.
  - Autentica com Bearer (ou cookie). Tem heartbeat em comentário (`:`).
- Não há WebSocket no código.

## 5. CMS e conteúdo

### Strapi (se `strapiApiUrl` / `overrideStrapiUrl` existir)

- Base: `settings.strapiApiUrl` (aqui `/cms`).
- `GET /{modelo}?populate=deep&locale={locale}` e `?filters[nameId][$eq]=...`.
- `GET /i18n/locales`.
- Modelos usados (`src/contenful/types.ts`): landing-page, casino-page, poker-page, info-page, footer, global, profile-page, popup-app-install, popup-notification, popup-manager, sports-page, side-menu-content, promo-page, user-level, news-article, news-page-banner, onboarding-page, app-landing-page, referrals-banner, not-found-page, casino-pages.

### Contentful (alternativa)

- Space e token vêm de `contenfulSpaceId` e `contentfulAccessToken`.
- Os mesmos modelos de conteúdo acima.

## 6. Traduções

- `GET /rest/translations/{locale}` (i18next-http-backend, cross-domain).
- Fallback: locale padrão do CMS.

## 7. Configuração do operador (`GET /rest/settings`)

A interface tem **106 campos**. Principais grupos:

- **Produtos**: `casinoEnabled`, `sportsbookEnabled`, `pokerEnabled`, `originalsEnabled`, `racingEnabled`, `vouchersEnabled`, `bonusEnabled`.
- **Sportsbook**: `sportsbookProvider` (BETBY, SABA, SONG88, ULTRAPLAY), `sportsbookConfig.providers[].pathname`.
- **Pagamentos**: `currencies[]`, `transferLimits[]`, `onramperCurrencies`, `forceWithdrawCurrency`, `useStoreInsteadOfDeposit`, `displayFiatExchangeByDefault`.
- **Conta/KYC**: `kyc*` (10 flags), `requiredUserAttributes`, `mfaEnabled`, `requireEmailVerifiedForPasswordReset`, `requirePhoneVerifiedForPasswordReset`, `termsVersion`, `minimumAge`, `showUserLevel`.
- **Auth**: `sessionAuth`, `tokenLoginEnabled`, `emailSignupAvailable`, `phoneSignupAvailable`, `loginThrottleEnabled`, `maxLoginCount`, `loginRequestInterval`, `loginRequestCoolDown`, `loginRedirectUrl`.
- **PWA**: `pwaEnabled`, `pwaEnabledAndroid`, `pwaEnabledIOS`, `pwaEnabledWindows`, `clientManifest`, `appInstallButtonsEnabled`, `appNativePromptEnabled`, `appPopupEnabled`.
- **Tracking**: `googleAnalyticsId`, `facebookAppId`, `useAmplitude`, `amplitudeApiKey`, `thirdPartyTrackingParams`, `acquisitionScript`.
- **Tema**: `title`, `operatorName`, `operatorIconUrl`, `cssOverrideUrl`, `customScripts`, `menu`, `languageOrder`, `currencyOrder`, `canonicalBaseUrl`.
- **Suporte**: `zendeskEnabled`, `zendeskKeyId`, `zendeskWidgetKey`, `freshChatEnabled`, `freshChatHost`, `freshChatWidgetSiteId`, `freshChatWidgetToken`.
- **Segurança**: `reCaptchaSettings{enabled,siteKey,actions}`, `googleOneTapSettings`, `fingerprintEnabled`, `fingerprintDomain`, `fingerprintPublicKey`.
- **Outros**: `widgets[]` (`nameId`, `scriptUrl`, `variableName`), `blinkLobbyUrl`, `contenfulSpaceId`, `contentfulAccessToken`, `strapiApiUrl`, `countryBlockEnabled`, `ndrpBlockingCategories`, `pushNotificationsEnabled`.

### Todos os campos

```
acquisitionScript                 amplitudeApiKey                   appInstallButtonsEnabled          
appNativePromptEnabled            appPopupEnabled                   blinkLobbyUrl                     
bonusEnabled                      bundleBonusCurrency               canonicalBaseUrl                  
casinoEnabled                     clientManifest                    contenfulSpaceId                  
contentfulAccessToken             countryBlockEnabled               cssOverrideUrl                    
currencies                        currencyOrder                     customScripts                     
defaultFiatExchangeCurrency       delayAppInstallPopup              displayFiatExchangeByDefault      
emailSignupAvailable              facebookAppId                     faqPageEnabled                    
fingerprintDomain                 fingerprintEnabled                fingerprintPublicKey              
forceWithdrawCurrency             freshChatConfig                   freshChatEnabled                  
freshChatHost                     freshChatWidgetSiteId             freshChatWidgetToken              
googleAnalyticsId                 googleOneTapSettings              id                                
iosMediaJSON                      kycAllNewUsers                    kycAvailable                      
kycAvailableNewUsers              kycDepositNewUsers                kycOnAllRequired                  
kycOnDepositRequired              kycOnPlayRequired                 kycOnWithdrawRequired             
kycPlayNewUsers                   kycWithdrawNewUsers               languageOrder                     
loginRedirectUrl                  loginRequestCoolDown              loginRequestInterval              
loginThrottleEnabled              loginsRequiredForPushPrompt       matiClientId                      
matiEnabled                       maxLoginCount                     maxVerificationAttempts           
menu                              mfaEnabled                        minimumAge                        
ndrpBlockingCategories            noOfTimeBeforeHidingPrompt        noOfTimeBeforePromptingAgain      
oneTapEnabled                     onramperCurrencies                operatorIconUrl                   
operatorName                      originalsEnabled                  phoneSignupAvailable              
pokerEnabled                      pushNotificationsEnabled          pwaEnabled                        
pwaEnabledAndroid                 pwaEnabledIOS                     pwaEnabledWindows                 
racingEnabled                     reCaptchaSettings                 requireEmailVerifiedForPasswordReset
requirePhoneVerifiedForPasswordResetrequireUserChannelVerification    requiredUserAttributes            
sessionAuth                       showCurrencySelectOnSignup        showUserLevel                     
skipDepositPageOnRegister         sportsbookConfig                  sportsbookEnabled                 
sportsbookProvider                startPokerOnOpen                  strapiApiUrl                      
termsVersion                      thirdPartyTrackingParams          tippingEnabled                    
title                             tokenLoginEnabled                 transferLimits                    
useAmplitude                      useInfoTextSignup                 useStoreInsteadOfDeposit          
vouchersEnabled                   widgets                           zendeskEnabled                    
zendeskKeyId                      zendeskSharedSecret               zendeskSharedSecretConfigured     
zendeskWidgetKey                  
```

## 8. Integrações e serviços de terceiros

| Integração | Como é usada | Chaves/config |
|---|---|---|
| Betby (sportsbook) | SDK `bt-renderer` em iframe; recebe token e `proxyUrl` (`apiUrl`). Eventos onLogin/onRegister/onRecharge/onRouteChange. | `sportsbookProvider=BETBY`, `config.brand_id`, `themeName`, `token` |
| Saba / Song88 / Ultraplay | Redireciona para URL de launch devolvida pelo backend. | `sportsbookProvider` |
| Latrobet (racebook) | Launch anônimo e logado. | `racingEnabled` |
| Poker (Glife) | Launch com token, contagem de jogadores, iframe embedded. | `pokerEnabled`, `startPokerOnOpen` |
| Aggregator de casino | `launch` e `launch-demo` devolvem `url`; Blink lobby. | `casinoEnabled`, `blinkLobbyUrl` |
| PaymentIQ | Cashier embutido (`paymentiq-cashier-bootstrapper`) para depósito/saque. | provider `paymentiq` em `/payments/*` |
| Outros PSPs | Providers do front: coinpayments, simbet, gbl, voucher, nowpayments, agent, test, glife, mayaminiapp. | `/rest/payments/methods` |
| Onramper | Compra de cripto; URL de launch. | `onramperCurrencies` |
| Strapi | CMS headless. | `strapiApiUrl` |
| Contentful | CMS alternativo. | `contenfulSpaceId`, `contentfulAccessToken` |
| Flipt | Feature flags por snapshot. | `fliptUrl`, `fliptEnvironment`, namespace `default` |
| FingerprintJS Pro | Anti-fraude no login/registro. | `fingerprintDomain`, `fingerprintPublicKey` |
| reCaptcha v3 | Login, registro, reset, verificação. | `reCaptchaSettings` |
| Google One Tap / SSO | Nonce, lista de IdPs, login SSO. | `googleOneTapSettings` |
| Facebook SDK | Login social. | `facebookAppId` |
| Zendesk | Chat com JWT emitido pelo backend. | `zendeskEnabled`, `zendeskWidgetKey` |
| Freshchat | Chat alternativo. | `freshChat*` |
| Amplitude | Analytics de login/eventos. | `useAmplitude`, `amplitudeApiKey` |
| GTM / pixels | Scripts e parâmetros de afiliado em cookie `ext_*`. | `googleAnalyticsId`, `thirdPartyTrackingParams`, `customScripts` |
| Web Push | VAPID: `GET /notifications/key`, subscribe/unsubscribe. | `pushNotificationsEnabled` |
| Metamap | KYC. | env `NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL` |
| Mati | Verificação de identidade. | `matiEnabled`, `matiClientId` |
| Maya Mini App | Login e pagamentos dentro do app Maya. | `/user/authenticate/mayaminiapp` |
| CloudWatch RUM | Telemetria no boot. | embutido |
| Service worker | Registrado em produção (`sw.js?v=buildId`) para push/offline. | `SW_BUILD_ID` |

## 9. Pagamentos — modelo esperado

- `GET /payments/methods` → mapa `moeda → PaymentMethod[]` (`code`, `provider`, `depositEnabled`, `withdrawEnabled`, `networks[]`, limites, KYC).
- Depósito: `GET /payments/deposit/context/{provider}/{method}/{currency}` → formulário; `POST /payments/deposit/perform/{paymentId}`; `POST /payments/payment-dialog/{provider}` para PSP com iframe.
- Saque: `GET /payments/withdraw/context/...`; `POST /payments/withdraw/{provider}`; `GET /payments/withdraw/cancel/{paymentId}`.
- Voucher: `POST /payments/voucher/redeem/{code}`.
- Lista: `POST /payments/list-projections`; transferência entre jogadores: `POST /transaction/transfer-to-player`.
- Estados: `PaymentStatus` (INITIATED, PENDING, SETTLING, COMPLETED, FAILED, CANCELED, RESOLVED...), `PaymentResultCode`, `WithdrawPermitted`.
- `LaunchBetbyResponse` e `LaunchUrl` mostram que o backend também checa bônus ativo e KYC antes do launch.

## 10. Enums principais (contrato de valores)

| Enum | Valores |
|---|---|
| Product | POKER, CASINO, SPORTSBOOK, PAYMENT, RACING, MAYAMINIAPP, GLIFE |
| SportsbookProvider | BETBY, SABA, SONG88, ULTRAPLAY |
| PaymentType | DEPOSIT, WITHDRAWAL, AUTH, BONUS, CORRECTION |
| PaymentStatus | INITIATED, PENDING, SETTLING, FAILED, FAILED_PERMANENTLY, COMPLETED, DECLINED, CANCELED, RESOLVED, PLACEHOLDER |
| PaymentResultCode | OK, DECLINED (17 variantes: bônus ativo, KYC, limite, conta bloqueada...), ERROR |
| WithdrawPermitted | YES, AMOUNT_TOO_SMALL, BONUS_ACTIVE, KYC_REQUIRED, DEPOSITS_WAITING_TO_CLEAR, REJECTED_* |
| RewardType | freespins, cash, freebet |
| RewardStatus | NEW, CLAIMED |
| UserBonusStatus | RUNNING, COMPLETED, CANCELED, EXPIRED, BUSTED |
| UserMessageType | REWARD_RECEIVED, DEPOSIT_COMPLETE, WITHDRAW_*, BONUS_*, BET_*, LEVEL_UP... |
| UserMessageCategory | GENERIC, REWARD, BONUS, PAYMENT, GAME |
| RegistrationStatus | SUCCESS, EMAIL_EXIST, SCREEN_NAME_EXIST, PHONE_EXIST, INVALID_DATA, BLOCKED_COUNTRY, UNDER_AGE, DENIED... |
| MultiFactorAuthProvider | OTP, EMAIL, SMS |
| NdrpCategory | GEL, GOVERNMENT, LICENSEE |

## 11. Variáveis de ambiente do front

| Variável | Uso |
|---|---|
| NANO_PLAYER_FRONTEND_STRAPI_URL | Força a URL do Strapi |
| NANO_PLAYER_FRONTEND_CSS_URL | Força o CSS override |
| NANO_PLAYER_FRONTEND_FLIPT_URL | URL do Flipt |
| NANO_PLAYER_FRONTEND_FLIPT_ENVIRONMENT | Environment do Flipt |
| NANO_PLAYER_FRONTEND_ROUTES | Rotas extras em runtime (JSON) |
| NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL | Script do Metamap |
| SW_BUILD_ID | Versão do service worker |
| BASE_URL | Base do build (Vite) |

## 12. Estado no navegador

**Cookies**: `activeLocale`, `ext_{param}` (afiliado, 4 dias), cookie de refresh (HttpOnly), cookie de sessão (modo SESSION).

**localStorage**: `config.json`, `strapiApiUrlOverride`, `contentful_environment`, `css_override`, `featureFlags`, `auditflag`, `token`, `salt`, `userId`, `countryCode`, `skipGeoIpCheck`, `lastProductUsed`, `lastCurrency`, `lastSelectedCurrency`, `menustate`, `LAST_VISITED_ROUTE`, `previousPath`, `readCCNote`, `hideSmallAmounts`, `notificationKey`, `offersSeen`, `appinstalled`, `loadPoker`, `disableCredentials`, `disableToasts`, `tokenRefId`, `legendz-redirect-modal`.

## 13. Lacunas deste inventário

- Corpo exato das respostas: só os tipos TypeScript. O backend define os campos opcionais.
- Regras de negócio (bônus, turnover, limites) ficam no servidor; o front só exibe.
- Rotas de admin/listagem que o front não chama continuam na lista, porque existem no cliente gerado.
- Betby e PSPs têm APIs próprias que o backend proxya; não aparecem aqui.
- Nada foi testado contra o backend real: CORS bloqueia e o snapshot local é parcial.
