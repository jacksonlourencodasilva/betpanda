import { HttpService } from "../http/HttpService";
import {
  AppContext,
  AuthToken,
  BalanceAndBonus,
  GlifeAuthCodePayload,
  GoogleOneTapNonce,
  InvitationMaxLimit,
  LoginResponse,
  LoginVerification,
  ManualLoginRequest,
  MultiFactorAuthProvider,
  MultiFactorAuthResponse,
  NextUpcomingCashback,
  PasswordPolicyDescriptor,
  PasswordResetResponse,
  PasswordValidationRequest,
  PasswordValidationResponse,
  RegistrationRequest,
  RegistrationResponse,
  RequestPrincipalVerification,
  ResetPasswordRequest,
  TokenLoginRequest,
  UserInfo,
  UserJourneyAndAttributes,
  UserLevelView,
  WidgetAuthentication,
  SSOLoginRequest,
  IdpLoginParameters,
} from "../http/protocol";
import { AxiosHeaders } from "axios";

export type ResetPasswordChannel = "email" | "sms";

export class UserService {
  httpBackend: HttpService;

  constructor(httpBackend: HttpService) {
    this.httpBackend = httpBackend;
  }

  verifyChannelCode(userUid: string, code: string, link = false): Promise<unknown> {
    return this.httpBackend.get(`/user/verify/${userUid}/${code}/${link}`);
  }

  // The endpoint's path requires the trailing segment, and confirming a code answers with no body.
  verifyLinkCode(userUid: string, code: string, link = true): Promise<void> {
    return this.httpBackend.get<void>(`/user/verify/${userUid}/${code}/${link}`);
  }

  requestVerificationPrincipal(principal: string, verification: LoginVerification, token?: string): Promise<unknown> {
    const headers = token ? AxiosHeaders.from({ "x-captcha-token": token }) : undefined;
    return this.httpBackend.post<unknown, RequestPrincipalVerification>(
      "/user/request-principal-verification",
      { principal: principal, verification: verification },
      headers,
    );
  }

  logout(): Promise<unknown> {
    return this.httpBackend.get("/user/logout");
  }
  updateUser(attributes: { [key: string]: string }): Promise<UserInfo> {
    return this.httpBackend.post<UserInfo, { [key: string]: string }>("/user/update-attributes", attributes);
  }
  fetchUserInfo(): Promise<UserInfo> {
    return this.httpBackend.get("/user/details");
  }

  fetchBalances(currencies?: string[], skipBalance?: boolean): Promise<BalanceAndBonus> {
    return this.httpBackend.post("/user/account-balances-and-bonuses", { currencies, skipBalance });
  }
  fetchUserJourney(): Promise<UserJourneyAndAttributes> {
    return this.httpBackend.get<UserJourneyAndAttributes>("/user/user-journey");
  }
  register(req: RegistrationRequest, token?: string): Promise<RegistrationResponse> {
    const headers = token ? AxiosHeaders.from({ "x-captcha-token": token }) : undefined;
    return this.httpBackend.post("/user/create-account", req, headers);
  }
  login(req: ManualLoginRequest, token?: string, appContext?: AppContext): Promise<LoginResponse> {
    let headers: AxiosHeaders | undefined = undefined;
    if (token || appContext) {
      const base: Record<string, string> = {};
      if (token) base["x-captcha-token"] = token;
      if (appContext) base["x-preferred-app-context"] = appContext;
      headers = AxiosHeaders.from(base);
    }
    return this.httpBackend.post("/user/authenticate", req, headers);
  }
  loginWithToken(req: TokenLoginRequest): Promise<LoginResponse> {
    return this.httpBackend.post("/user/authenticate/token", req);
  }
  loginWithSso(req: SSOLoginRequest, rawQuery: string, token?: string): Promise<LoginResponse> {
    let headers: AxiosHeaders | undefined = undefined;
    if (token) {
      const base: Record<string, string> = {};
      base["x-captcha-token"] = token;
      headers = AxiosHeaders.from(base);
    }
    const url = "/user/authenticate/sso" + (rawQuery ?? "");
    return this.httpBackend.post(url, req, headers);
  }
  listSso(): Promise<IdpLoginParameters[]> {
    return this.httpBackend.get<IdpLoginParameters[]>("/user/sso/list");
  }
  getOneTapNonce(): Promise<GoogleOneTapNonce> {
    return this.httpBackend.get<GoogleOneTapNonce>("/user/sso/one-tap/nonce");
  }
  facebookLogin(facebookToken: string): Promise<LoginResponse> {
    return this.httpBackend.post("/user/authenticate/facebook", { facebookToken: facebookToken });
  }

  requestResetPassword(address: string, channel: ResetPasswordChannel, token?: string): Promise<unknown> {
    const headers = token ? AxiosHeaders.from({ "x-captcha-token": token }) : undefined;
    return this.httpBackend.get(`/user/recover-password/${channel}/${encodeURIComponent(address)}`, headers);
  }

  resetPassword(request: ResetPasswordRequest): Promise<PasswordResetResponse> {
    return this.httpBackend.post("/user/password/reset", request);
  }

  getPasswordPolicy(): Promise<PasswordPolicyDescriptor> {
    return this.httpBackend.get<PasswordPolicyDescriptor>("/user/password/policy");
  }

  // Server-only UX feedback (the classpath blocklist). Feedback-only: it never gates submission and
  // the caller must swallow a 429 from the per-IP rate limiter rather than treat it as a failure.
  validatePassword(request: PasswordValidationRequest): Promise<PasswordValidationResponse> {
    return this.httpBackend.post<PasswordValidationResponse, PasswordValidationRequest>("/user/password/validate", request);
  }

  updateUserSettings(key: string, value: string): Promise<unknown> {
    return this.httpBackend.put(`/user/settings/${key}/${value}`);
  }

  getUserSettings(key: string): Promise<string> {
    return this.httpBackend.get(`/user/settings/${key}`);
  }

  setKycStarted(): Promise<unknown> {
    return this.httpBackend.get(`/user/kyc-started`);
  }

  getUserLoginTokens(): Promise<AuthToken[]> {
    return this.httpBackend.get("/token/all");
  }

  getTokenByRefId(id: number): Promise<AuthToken> {
    return this.httpBackend.get("/token/token/" + id);
  }

  clearUserLoginToken(id: number): Promise<unknown> {
    return this.httpBackend.get(`/token/token/delete/${id}`);
  }

  clearAllUserLoginTokens(): Promise<unknown> {
    return this.httpBackend.get("/token/all/clear");
  }
  enableMfa(provider: MultiFactorAuthProvider): Promise<MultiFactorAuthResponse> {
    return this.httpBackend.post("/user/mfa/enable", { provider: provider });
  }
  verifyMfa(provider: MultiFactorAuthProvider, code: string): Promise<unknown> {
    return this.httpBackend.post("/user/mfa/verify", { provider: provider, verificationCode: code });
  }
  fetchUserLevelView(): Promise<UserLevelView> {
    return this.httpBackend.get("/user/level");
  }
  widgetsAuthenticate(currency?: string, nameId?: string): Promise<WidgetAuthentication[]> {
    const queryParameters = new URLSearchParams();
    if (currency) queryParameters.set("currency", currency);
    if (nameId) queryParameters.set("nameId", nameId);
    const query = queryParameters.toString();
    return this.httpBackend.get("/user/widget-authentication" + (query ? "?" + query : ""));
  }

  async affiliateTrackerClicked(tracker: string): Promise<unknown> {
    return this.httpBackend.get("/user/affiliate/" + tracker);
  }

  referralTrackerClicked(referral: string): Promise<unknown> {
    return this.httpBackend.get("/user/referral/" + referral);
  }

  async getReferrals(): Promise<unknown> {
    return this.httpBackend.get("/user/referrals");
  }

  async getInvitationsMaxLimit(): Promise<InvitationMaxLimit> {
    return this.httpBackend.get("/user/referrals/max-invitation");
  }

  async updateUserLocale(locale: string) {
    return this.httpBackend.post(`/user/locale/${locale}`, null);
  }

  async validateMayaSessionId(sessionId: string): Promise<UserInfo> {
    return this.httpBackend.post(`/user/authenticate/mayaminiapp`, { sessionId });
  }

  async getNextUpcomingCashbackForUser(): Promise<NextUpcomingCashback[]> {
    return this.httpBackend.get(`/user/upcoming-cashbacks`);
  }

  // Not user specific ( to have cashback counter for unAuth users )
  async getNextUpcomingCashbackForPublic(): Promise<NextUpcomingCashback[]> {
    return this.httpBackend.get(`/user/upcoming-cashback-time`);
  }

  async sendGlifeAuthCode(authCode: string, deviceId: string, authCodePayload: GlifeAuthCodePayload): Promise<UserInfo> {
    return this.httpBackend.post(`/user/authenticate/glife`, { authCode, deviceId, authCodePayload });
  }

  async createDeferredSignup(deviceId: string): Promise<UserInfo> {
    return this.httpBackend.post(`/user/authenticate/glife/deferred`, { deviceId });
  }

  async getOneTimeToken(): Promise<{ token: string }> {
    return this.httpBackend.get(`/user/glife/one-time-token`);
  }

  async authenticeWithOneTimeToken(token: string): Promise<UserInfo> {
    return this.httpBackend.post(`/user/authenticate/glife/one-time-token`, { token });
  }
}
