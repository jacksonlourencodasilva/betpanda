import "./FreshChatButton.scss";
import * as React from "react";
import { useEffect, useState } from "react";
import { Route, Switch, useLocation } from "react-router-dom";
import { SportsbookProvider } from "../http/protocol";
import { getPathType } from "../onboardingpage/modalview/utils";
import { useAppSelector } from "../RootReducer";
import { getLoggedIn } from "../selectors/user-selectors";
import { CHAT_CLOSED, CHAT_OPENED, openFreshChat } from "./FreshChatWidget";

export const FreshChatButton = (props: { gameView?: boolean }) => {
  const mobile = useAppSelector((app) => app.settings.mobile);
  const showCashierModal = useAppSelector((app) => app.payments.cashier && app.payments.cashier.showCashierModal);
  const sportsbookProvider = useAppSelector((app) => app.settings.settings?.sportsbookProvider);
  const loggedIn = useAppSelector((app) => getLoggedIn(app));
  const showMenuMobile = useAppSelector((app) => app.user.displayMenuMobile);
  const showBalanceDropdown = useAppSelector((app) => app.user.displayBalanceDropdown);
  const [chatOpened, setChatOpened] = useState(false);
  useEffect(() => {
    const listener = (event: MessageEvent<string>): void => {
      // Game iframes and third-party widgets share this channel; only the widget's own same-origin events may hide the button.
      if (event.origin !== window.location.origin) {
        return;
      }
      if (event.data === CHAT_OPENED) {
        setChatOpened(true);
      } else if (event.data === CHAT_CLOSED) {
        setChatOpened(false);
      }
    };
    window.addEventListener("message", listener);
    return () => {
      window.removeEventListener("message", listener);
    };
  }, []);

  if (chatOpened) {
    return <></>;
  }

  const btn = (
    <ChatButton
      loggedIn={loggedIn}
      mobile={mobile}
      cashierModal={showCashierModal}
      showMenuMobile={showMenuMobile}
      showBalanceDropdown={showBalanceDropdown}
    />
  );

  if (!mobile && props.gameView) {
    return btn;
  }
  return (
    <>
      <Switch>
        <Route
          exact
          path="/poker/play"
        ></Route>
        <Route
          exact
          path="/casino/play/:gameId/:provider"
        ></Route>
        <Route
          exact
          path="/casino/play/:gameId/:provider/:mode"
        ></Route>
        <Route
          exact
          path="/sportsbook"
        >
          {sportsbookProvider != SportsbookProvider.ULTRAPLAY && btn}
        </Route>
        <Route path={"/"}>{btn}</Route>
      </Switch>
    </>
  );
};

export const ChatButton = (props: { loggedIn: boolean; mobile?: boolean; cashierModal?: boolean; showMenuMobile?: boolean; showBalanceDropdown?: boolean }) => {
  const location = useLocation();
  const modalclass = location && getPathType(location?.search as string);
  const showAccount = location.pathname && location.pathname.includes("/account/");
  return (
    <div
      className={
        "hide-in-context chat-button-wrapper " +
        (props.loggedIn ? "logged-in " : "") +
        (props.mobile ? "mobile " : "") +
        (modalclass ? `${modalclass} ` : "") +
        (props.cashierModal ? "show-cashier " : "") +
        (props.showMenuMobile ? "show-menu-mobile " : "") +
        (props.showBalanceDropdown ? "show-balance " : "") +
        (showAccount ? "show-account " : "")
      }
      role="button"
      data-testid="chat-button"
      data-ember-action=""
      onClick={() => void openFreshChat()}
    >
      <div className="icon"></div>
    </div>
  );
};
