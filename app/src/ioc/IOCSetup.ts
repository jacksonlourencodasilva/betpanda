import { UserBonusService } from "../bonus/UserBonusService";
import { CasinoService } from "../casino/CasinoService";
import { PokerService } from "../casino/PokerService";
import ContentfulClientService from "../contenful/ContentfulClientService";
import StrapiClient from "../contenful/StrapiClient";
import { FeatureFlagsService } from "../core/feature-flags/FeatureFlagService";
import { FacebookApi } from "../FacebookApi";
import { HttpService } from "../http/HttpService";
import { JwtStore } from "../http/JwtStore";
import { RefreshCoordinator } from "../http/RefreshCoordinator";
import { Config } from "../http/Types";
import { MessageService } from "../messages/MessageService";
import { NotificationsService } from "../notifications/NotificationsService";
import { PaymentsService } from "../payments/PaymentsService";
import { RacingService } from "../racing/RacingService";
import { CashbackService } from "../shared/cashback/CashbackService";
import { UserRewardService } from "../rewards/UserRewardService";
import { SettingsService } from "../settings/SettingsService";
import { SportsbookService } from "../sports/SportsbookService";
import { BundleServicee } from "../store/BundleService";
import { TransactionService } from "../transactions/TransactionService";
import { GeoIpService } from "../user/GeoIpService";
import { PublicProfileService } from "../user/PublicProfileService";
import { UserService } from "../user/UserService";

let container: AppContext;

interface AppContext {
  getUserService(): UserService;
  getHttpService(): HttpService;
  getJwtStore(): JwtStore;
  getRefreshCoordinator(): RefreshCoordinator;
  getCasinoService(): CasinoService;
  getPokerService(): PokerService;
  getSportsbookService(): SportsbookService;
  getRacingService(): RacingService;
  getPaymentsService(): PaymentsService;
  getTransactionService(): TransactionService;
  getContentfulClientService(): ContentfulClientService;
  getSettingsService(): SettingsService;
  getFacebookApi(): FacebookApi;
  getBundleService(): BundleServicee;
  getNotificationsService(): NotificationsService;
  getGeoIpService(): GeoIpService;
  getUserBonusService(): UserBonusService;
  getMessageService(): MessageService;
  getUserRewardService(): UserRewardService;
  getCashbackService(): CashbackService;
  getStrapiClient(): StrapiClient;
  getFeatureFlagsService(): FeatureFlagsService;
  getPublicProfileService(): PublicProfileService;
}

export function wireApplication(config: Config, spaceId: string, accessToken: string, fb: FacebookApi, strapiApiUrl?: string) {
  const jwtStore = new JwtStore();
  const refreshCoordinator = new RefreshCoordinator(config.baseUrl, jwtStore);
  const httpService = new HttpService(config.baseUrl, jwtStore, refreshCoordinator);
  const userService = new UserService(httpService);
  const casinoService = new CasinoService(httpService);
  const pokerService = new PokerService(httpService);
  const sportsbookService = new SportsbookService(httpService);
  const racingService = new RacingService(httpService);
  const paymentsService = new PaymentsService(httpService);
  const transactionService = new TransactionService(httpService);
  const contentfulClientService = new ContentfulClientService(spaceId, accessToken, false);
  const settingsService = SettingsService.getInstance(httpService);
  const bundleService = new BundleServicee(httpService);
  const notificationsService = new NotificationsService(httpService);
  const geoIpService = new GeoIpService(httpService);
  const userBonusService = new UserBonusService(httpService);
  const messageService = new MessageService(httpService);
  const userRewardService = new UserRewardService(httpService);
  const cashbackService = new CashbackService(httpService);
  const strapiClient = new StrapiClient(strapiApiUrl);
  const featureFlagsService = FeatureFlagsService.getInstance();
  const publicProfileService = new PublicProfileService(httpService);
  container = {
    getHttpService: () => httpService,
    getJwtStore: () => jwtStore,
    getRefreshCoordinator: () => refreshCoordinator,
    getUserService: () => userService,
    getCasinoService: () => casinoService,
    getPokerService: () => pokerService,
    getSportsbookService: () => sportsbookService,
    getRacingService: () => racingService,
    getPaymentsService: () => paymentsService,
    getTransactionService: () => transactionService,
    getContentfulClientService: () => contentfulClientService,
    getSettingsService: () => settingsService,
    getFacebookApi: () => fb,
    getBundleService: () => bundleService,
    getNotificationsService: () => notificationsService,
    getGeoIpService: () => geoIpService,
    getUserBonusService: () => userBonusService,
    getMessageService: () => messageService,
    getUserRewardService: () => userRewardService,
    getCashbackService: () => cashbackService,
    getStrapiClient: () => strapiClient,
    getFeatureFlagsService: () => featureFlagsService,
    getPublicProfileService: () => publicProfileService,
  };
}
export function getContainer(): AppContext {
  return container;
}
