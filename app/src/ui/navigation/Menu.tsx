import { useState, useRef, useCallback, useEffect } from "react";
import { Modal } from "react-bootstrap";
import { isMobile } from "react-device-detect";
import { useDispatch, useSelector } from "react-redux";
import { NavLink } from "react-router-dom";
import { FeatureFlags, useFeatureFlag } from "../../core/feature-flags/FeatureFlagContext";
import { AppContext } from "../../http/protocol";
import { t } from "../../i18n";
import { toggleShowUserNavigation } from "../../navigation/NavigationActions";
import { showCashier } from "../../payments/DepositActions";
import { CashierSection } from "../../payments/PaymentsReducer";
import { AppState } from "../../RootReducer";
import { getMessageNotificationUnreadCount, getUnseenBonusOffers, getUnseenRewards } from "../../selectors/messages-selector";
import { getAppContext, getIsMayaMiniAppContext } from "../../selectors/settings-selectors";
import { fetchSettings } from "../../settings/SettingsActions";
import { fetchBalance, logout } from "../../user/UserActions";
import { BrandA } from "../buttons/buttons";
import { Icon } from "../../core/ui/atoms/Icon/Icon";
import "../../layout/styles/MenuButton.scss";
import "./styles/Menu.scss";

export const MenuCloseButton = () => (
  <svg
    version="1.1"
    xmlns="http://www.w3.org/2000/svg"
    x="0px"
    y="0px"
    width="20px"
    height="20px"
    viewBox="-36.5 91.5 648.5 684.99"
  >
    <polygon
      className="icon-fill"
      points="356.28,433.98 599.55,167.05 611.11,154.38 599,142.22 562.78,105.85 549.45,92.47 536.72,106.43
                                            287.76,379.61 38.77,106.43 26.04,92.46 12.71,105.86 -23.51,142.26 -35.61,154.41 -24.06,167.08 219.22,434.01 -24.05,700.94
                                            -35.61,713.61 -23.5,725.76 12.72,762.13 26.05,775.52 38.78,761.56 287.74,488.38 536.73,761.56 549.46,775.53 562.79,762.13
                                            599.01,725.73 611.11,713.58 599.56,700.91 "
    />
  </svg>
);

interface MenuProps {
  open?: boolean;
  close?: () => void;
}

export function Menu({ open = false, close }: MenuProps) {
  const dispatch = useDispatch();
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useSelector((state: AppState) => state.user);
  const settings = useSelector((state: AppState) => state.settings.settings);
  const unreadMessages = useSelector(getMessageNotificationUnreadCount);
  const unseenBonusOffers = useSelector(getUnseenBonusOffers);
  const unseenRewards = useSelector(getUnseenRewards);
  const isMayaMiniApp = useSelector(getIsMayaMiniAppContext);
  const appContext = useSelector(getAppContext);
  const [loggingOut, setLoggingOut] = useState(false);
  const [withdrawClicked, setWithdrawClicked] = useState(false);
  // removed unused Mati modal state
  const [showInsufficientFundsModal, setShowInsufficientFundsModal] = useState(false);
  const insufficientFundsMessage = "";
  const isReferAFriendEnabled = useFeatureFlag(FeatureFlags.REFER_A_FRIEND);
  const isRewardsHubEnabled = useFeatureFlag(FeatureFlags.REWARDS_HUB);
  const kycOnWithdrawRequired = settings?.kycOnWithdrawRequired;

  const handleCloseMenu = useCallback(() => {
    close?.();
  }, [close]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (open && containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleCloseMenu();
      }
    };

    document.addEventListener("mousedown", onClickOutside);
    dispatch(toggleShowUserNavigation(true));

    if (!settings) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(fetchSettings() as any);
    }

    setTimeout(() => document.getSelection()?.removeAllRanges(), 1);

    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      dispatch(toggleShowUserNavigation(false));
    };
  }, [dispatch, open, settings, handleCloseMenu]);

  function handleWithdrawAndMati() {
    if (kycOnWithdrawRequired && user && !user.kycVerified) {
      setWithdrawClicked(!withdrawClicked);
    } else {
      dispatch(showCashier(true, CashierSection.WITHDRAW));
    }
  }

  function handleWithdrawAndCloseMenu() {
    handleWithdrawAndMati();
    handleCloseMenu();
  }

  function handleDepositAndCloseMenu() {
    dispatch(showCashier(true, CashierSection.DEPOSIT));
    handleCloseMenu();
  }

  function handleLogOut() {
    setLoggingOut(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(logout() as any);
  }

  function handleBalancesClick() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchBalance(false, false, [], false) as any);
    handleCloseMenu();
  }

  const insufficientFundsModal = () => (
    <Modal
      size="sm"
      aria-labelledby="contained-modal-title-vcenter"
      centered
      show={showInsufficientFundsModal}
      onHide={() => setShowInsufficientFundsModal(false)}
    >
      <Modal.Header closeButton />
      <Modal.Body>
        <p>{t("store.bundles.withdrawAmountNotValidText") + " " + insufficientFundsMessage}</p>
      </Modal.Body>
    </Modal>
  );

  if (!open) {
    return null;
  }

  return (
    <div
      className="menuContainer"
      data-test="menu-container"
      ref={containerRef}
    >
      <div className="menu">
        <div className="menu-title">{user?.attributes?.["screenName"] ?? ""}</div>
        <div
          className="menu-close"
          data-test="menu-close-button"
          onClick={handleCloseMenu}
        >
          <MenuCloseButton />
        </div>
        <nav className={`menuButtonWrapper ${isMobile ? "mobile" : ""}`}>
          <NavLink
            to="/account/profile"
            data-test="menu-item-profile"
            className="menu-button profile-button"
            onClick={handleCloseMenu}
          >
            <span className="icon">
              <Icon name="materialAccountCircle" />
            </span>
            <span className="title">{t("menu.profile")}</span>
          </NavLink>
          <NavLink
            to="/account/balances"
            data-test="menu-item-balances"
            className={"menu-button balances-button"}
            onClick={handleBalancesClick}
          >
            <span className={"icon"}>
              <Icon name="materialAccountBalanceWallet" />
            </span>
            <span className={"title"}>{t("menu.balances")}</span>
          </NavLink>
          <NavLink
            to="/account/transactions/wallet"
            data-test="menu-item-transactions"
            className={"menu-button transactions-button"}
            onClick={handleCloseMenu}
          >
            <span className={"icon"}>
              <Icon name="materialFormatListBulleted" />
            </span>
            <span className={"title"}>{t("menu.transactions")}</span>
          </NavLink>

          {settings && settings.showUserLevel && (
            <NavLink
              to="/account/vip-level"
              data-test="menu-item-vip-level"
              className={"menu-button vipLevel-button"}
              onClick={handleCloseMenu}
            >
              <span className={"icon"}>
                <Icon name="materialMilitaryTech" />
              </span>
              <span className={"title"}>{t("menu.vip-level")}</span>
            </NavLink>
          )}

          {settings && settings.bonusEnabled && (
            <NavLink
              to="/account/bonus"
              data-test="menu-item-bonus"
              className={"menu-button bonus-button"}
              onClick={handleCloseMenu}
            >
              <span className={"icon"}>
                <Icon name="materialCardGiftcard" />
              </span>
              <span className={"title"}>
                {t("menu.bonus")}
                {(unseenBonusOffers ?? 0) > 0 && <span className={"unread-notifications"}>{unseenBonusOffers}</span>}
              </span>
            </NavLink>
          )}
          <NavLink
            to="/account/rewards"
            data-test="menu-item-rewards"
            className={"menu-button bonus-button"}
            onClick={handleCloseMenu}
          >
            <span className={"icon"}>
              <Icon name="materialLocalActivity" />
            </span>
            <span className={"title"}>
              {t("menu.rewards")}
              {(unseenRewards ?? 0) > 0 && <span className={"unread-notifications"}>{unseenRewards}</span>}
            </span>
          </NavLink>
          {isRewardsHubEnabled && (
            <NavLink
              to="/account/rewards-hub"
              data-test="menu-item-rewards-hub"
              data-testid="menu-item-rewards-hub"
              className={"menu-button"}
              onClick={handleCloseMenu}
            >
              <span className={"icon"}>
                <Icon name="materialEmojiEvents" />
              </span>
              <span className={"title"}>{t("menu.rewards-hub", undefined, "Rewards Hub")}</span>
            </NavLink>
          )}
          <NavLink
            to="/account/messages"
            data-test="menu-item-messages"
            className={"menu-button messages-button"}
            onClick={handleCloseMenu}
          >
            <span className={"icon"}>
              <Icon name="materialMail" />
            </span>
            <span className={"title"}>
              {t("menu.messages")}
              {(unreadMessages ?? 0) > 0 && <span className={"unread-notifications"}>{unreadMessages}</span>}
            </span>
          </NavLink>

          {isReferAFriendEnabled && (
            <NavLink
              to="/account/referrals"
              data-test="menu-item-referrals"
              className={"menu-button referrals-button"}
              onClick={handleCloseMenu}
            >
              <span className={"icon"}>
                <Icon name="referAFriend" />
              </span>
              <span className={"title"}>{t("menu.referrals")}</span>
            </NavLink>
          )}

          {/* Withdraw */}
          <a
            data-test="menu-item-withdraw"
            // eslint-disable-next-line
            ph-autocapture="true"
            // eslint-disable-next-line
            ph-autocapture-event="withdraw"
            className="menu-button withdraw-button"
            onClick={handleWithdrawAndCloseMenu}
          >
            <span className="icon">
              <Icon name="materialCreditCard" />
            </span>
            <span className="title">{t("menu.withdraw")}</span>
          </a>
          {!isMayaMiniApp && appContext !== AppContext.GLIFE && (
            <BrandA
              className="menu-button logout-button"
              loading={loggingOut}
              onClick={handleLogOut}
            >
              <span className="icon">
                <Icon name="materialLogout" />
              </span>
              <span className="title">{t("menu.logout")}</span>
            </BrandA>
          )}
          <div className="deposit-button-container">
            <a
              data-test="menu-item-deposit"
              // eslint-disable-next-line
              ph-autocapture="true"
              // eslint-disable-next-line
              ph-autocapture-event="deposit"
              className="btn btn-cta small"
              onClick={handleDepositAndCloseMenu}
            >
              {t("global.depositButton")}
            </a>
          </div>
        </nav>
        {showInsufficientFundsModal && insufficientFundsModal()}
      </div>
    </div>
  );
}
