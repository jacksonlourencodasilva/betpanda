import { useDispatch, useSelector } from "react-redux";
import { Redirect, Route, Switch } from "react-router";
import BonusPage from "../bonus/BonusPage";
import { FeatureFlags, useFeatureFlag } from "../core/feature-flags/FeatureFlagContext";
import { t } from "../i18n";
import { showCashier } from "../payments/DepositActions";
import { CashierSection } from "../payments/PaymentsReducer";
import BalancesPage from "../profilepage/BalancesPage";
import MessagesPage from "../profilepage/MessagesPage";
import ProfilePage from "../profilepage/ProfilePage";
import { ReferralsPage } from "../profilepage/ReferralsPage/ReferralsPage";
import { CashbackTrackerSection } from "../shared/cashback/CashbackTrackerSection/CashbackTrackerSection";
import { UserRewardsPage } from "../rewards/UserRewardsPage";
import { RewardsHubPage } from "../rewards-hub/RewardsHubPage";
import { AppState } from "../RootReducer";
import { getLoggedIn } from "../selectors/user-selectors";
import TransactionsPage from "../transactions/ui/TransactionsPage";
import { AccountPageComponent, Content, Menu, MenuItem, MenuWithdrawIcon } from "../ui/AccountUI";
import UserLevel from "../userLevel/UserLevel";

export const AccountPage = () => {
  const dispatch = useDispatch();
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const userInfoLoaded = useSelector((app: AppState) => app.user.userInfoLoaded);
  const showUserLevel = useSelector((app: AppState) => {
    return app.settings && app.settings.settings && app.settings.settings.showUserLevel;
  });
  const isReferAFriendEnabled = useFeatureFlag(FeatureFlags.REFER_A_FRIEND);
  const isRakebackEnabled = useFeatureFlag(FeatureFlags.RAKEBACK);
  const isRewardsHubEnabled = useFeatureFlag(FeatureFlags.REWARDS_HUB);

  if (!userInfoLoaded) {
    return <AccountPageComponent />;
  }

  if (!loggedIn) {
    return <Redirect to={"/"} />;
  }

  return (
    <>
      <AccountPageComponent>
        <div className={"account-page-menu-col"}>
          <div className={"account-menu-sticky"}>
            <Menu>
              <MenuItem to={"/account/profile"}>
                <i className={"material-icons"}>account_circle</i>
                {t("menu.profile")}
              </MenuItem>
              <MenuItem to={"/account/balances"}>
                <i className={"material-icons"}>account_balance_wallet</i>
                {t("menu.balances")}
              </MenuItem>
              <MenuItem
                to={"/account/transactions/wallet"}
                isActive="/account/transactions"
              >
                <i className={"material-icons"}>format_list_bulleted</i>
                {t("menu.transactions")}
              </MenuItem>

              {showUserLevel && (
                <MenuItem to={"/account/vip-level"}>
                  <i className={"material-icons"}>military_tech</i>
                  {t("menu.vip-level")}
                </MenuItem>
              )}

              <MenuItem to={"/account/bonus"}>
                <i className={"material-icons"}>card_giftcard</i>
                {t("menu.bonus")}
              </MenuItem>
              <MenuItem to={"/account/rewards"}>
                <i className={"material-icons"}>local_activity</i>
                {t("menu.rewards")}
              </MenuItem>
              {isRewardsHubEnabled && (
                <MenuItem
                  to={"/account/rewards-hub"}
                  data-testid="account-menu-rewards-hub"
                >
                  <i className={"material-icons"}>emoji_events</i>
                  {t("menu.rewards-hub", undefined, "Rewards Hub")}
                </MenuItem>
              )}
              <MenuItem to={"/account/messages"}>
                <i className={"material-icons"}>mail</i>
                {t("menu.messages")}
              </MenuItem>
              {isReferAFriendEnabled && (
                <MenuItem to={"/account/referrals"}>
                  <i className={"material-icons"}>account_circle</i>
                  {t("menu.referrals")}
                </MenuItem>
              )}
            </Menu>
            <button
              // eslint-disable-next-line react/no-unknown-property
              ph-autocapture="true"
              // eslint-disable-next-line react/no-unknown-property
              ph-autocapture-event="withdraw"
              onClick={() => dispatch(showCashier(true, CashierSection.WITHDRAW))}
              className="btn btn-secondary withdraw-menu-button"
            >
              <MenuWithdrawIcon />
              {t("menu.withdraw")}
            </button>
          </div>
        </div>
        <Content
          // `before` renders above the routed page inside the content column —
          // add per-route sections to the Switch below to show them above a specific account page.
          before={
            isRakebackEnabled && (
              <Switch>
                <Route
                  path={"/account/rewards"}
                  component={CashbackTrackerSection}
                />
              </Switch>
            )
          }
        >
          <Route
            path={"/account/balances"}
            component={BalancesPage}
          />
          <Route
            path={"/account/profile"}
            component={ProfilePage}
          />
          <Route
            path={"/account/transactions/:subsection?"}
            component={TransactionsPage}
          />
          <Route
            path={"/account/bonus/:subsection?"}
            component={BonusPage}
          />
          <Route
            path={"/account/messages/:id?"}
            component={MessagesPage}
          />
          <Route
            path={"/account/rewards"}
            component={UserRewardsPage}
          />
          {isRewardsHubEnabled && (
            <Route
              path={"/account/rewards-hub"}
              component={RewardsHubPage}
            />
          )}
          <Route
            path={"/account/vip-level"}
            component={UserLevel}
          />
          {isReferAFriendEnabled && (
            <Route
              path={"/account/referrals"}
              component={ReferralsPage}
            />
          )}
        </Content>
      </AccountPageComponent>
    </>
  );
};
