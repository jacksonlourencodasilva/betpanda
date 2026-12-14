import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { LaunchUrl } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { showCashier } from "../payments/DepositActions";
import { AppState } from "../RootReducer";
import { getLoggedIn, isActiveCurrencyResolved } from "../selectors/user-selectors";
import LoginForm from "../ui/LoginForm";
import { logout } from "../user/UserActions";

enum PokerDesktopMessageType {
  loginToken = "loginToken",
  logout = "logout",
  cashierOpenRequested = "cashierOpenRequested",
}
type PokerDesktopMessage =
  | { action: PokerDesktopMessageType.loginToken; loginToken: string }
  | { action: PokerDesktopMessageType.logout }
  | { action: PokerDesktopMessageType.cashierOpenRequested };

const postMessage = (msg: PokerDesktopMessage) => {
  window.parent?.postMessage(msg, "*");
};
export const PokerDesktop = () => {
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const activeCurrency = useSelector((app: AppState) => app.user.activeCurrency);
  const currencyResolved = useSelector((app: AppState) => isActiveCurrencyResolved(app));
  const previousLoggedIn = useRef<boolean>();
  const tokenRequestPending = useRef(false);
  // The launch reads the currency at fire time: the balance response writes it in the same
  // reducer pass that opens the gate, so a dependency on it would only ever re-run the effect
  // and discard the launch it just started.
  const activeCurrencyRef = useRef(activeCurrency);
  activeCurrencyRef.current = activeCurrency;
  const dispatch = useDispatch();
  useEffect(() => {
    if (!loggedIn) {
      tokenRequestPending.current = false;
    } else if (previousLoggedIn.current === false) {
      tokenRequestPending.current = true;
    }
    previousLoggedIn.current = loggedIn;
  }, [loggedIn]);
  useEffect(() => {
    // Why the request waits on this: see isActiveCurrencyResolved.
    if (!loggedIn || !tokenRequestPending.current || !currencyResolved) {
      return;
    }
    tokenRequestPending.current = false;
    let sessionEnded = false;
    getContainer()
      .getPokerService()
      .getGameLaunchUrl(activeCurrencyRef.current)
      .then((r: LaunchUrl) => {
        const token = r.url?.slice(r.url?.lastIndexOf("/") + 1);
        // A response that lands after logout belongs to a session the player has left;
        // posting its token would log the poker client back in behind the login form.
        if (token && !sessionEnded) {
          postMessage({ action: PokerDesktopMessageType.loginToken, loginToken: token });
        }
      })
      .catch(() => {
        tokenRequestPending.current = true;
      });
    return () => {
      sessionEnded = true;
    };
  }, [loggedIn, currencyResolved]);

  useEffect(() => {
    const listener = (event: MessageEvent<PokerDesktopMessage>) => {
      if (event.data?.action === PokerDesktopMessageType.cashierOpenRequested) {
        dispatch(showCashier(true));
      } else if (event.data?.action === PokerDesktopMessageType.logout) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dispatch(logout() as any);
      }
    };
    window.addEventListener("message", listener);
    return () => {
      window.removeEventListener("message", listener);
    };
  }, [dispatch]);
  if (loggedIn) {
    return <></>;
  } else {
    return (
      <div style={{ maxWidth: "500px", margin: "10vh auto" }}>
        <LoginForm />
      </div>
    );
  }
};
export default PokerDesktop;
