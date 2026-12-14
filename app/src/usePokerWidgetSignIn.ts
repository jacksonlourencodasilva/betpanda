import { useEffect, useMemo, useRef, useState } from "react";
import { getWidgetSlotDomId, WIDGET_SLOT_IDS, WIDGET_SLOT_MOUNTED_EVENT, WidgetSlotMountedDetail } from "./core/ui/organisms/Widget/widgetSlotIds";
import { ScriptWidget } from "./http/protocol";
import { LoginStatus } from "./http/Types";
import { getContainer } from "./ioc/IOCSetup";
import { useAppSelector } from "./RootReducer";
import { POKER_WIDGET_NAME_ID, signInWidgets } from "./widgetSignIn";

/**
 * The poker client signs out whenever the player leaves poker, and its token is single-use and short-lived,
 * so it is signed in on every visit with a token minted for that visit.
 */
export const usePokerWidgetSignIn = (widgets: ScriptWidget[], scriptsLoaded: boolean): void => {
  const status = useAppSelector((app) => app.user.status);
  const activeCurrency = useAppSelector((app) => app.user.activeCurrency);
  // The active currency comes from the first balance response; once that has arrived (or failed) any
  // currency there is going to be is known, and the backend falls back on its own when there is none.
  const currencyResolved = useAppSelector((app) => !!app.user.activeCurrency || !!app.user.initialBalanceFetched || !!app.user.balanceError);
  const activeCurrencyRef = useRef(activeCurrency);
  const [pokerVisit, setPokerVisit] = useState(0);
  const pokerSignedInVisit = useRef<number | null>(null);
  const hasPokerWidget = useMemo(() => widgets.some((widget) => widget.nameId === POKER_WIDGET_NAME_ID), [widgets]);

  useEffect(() => {
    activeCurrencyRef.current = activeCurrency;
  }, [activeCurrency]);

  useEffect(() => {
    const onSlotMounted = (event: Event): void => {
      if ((event as CustomEvent<WidgetSlotMountedDetail | undefined>).detail?.slotId === WIDGET_SLOT_IDS.POKER__PLAY) {
        setPokerVisit((visit) => visit + 1);
      }
    };
    window.addEventListener(WIDGET_SLOT_MOUNTED_EVENT, onSlotMounted);
    return () => window.removeEventListener(WIDGET_SLOT_MOUNTED_EVENT, onSlotMounted);
  }, []);

  // A player who logs in again, possibly as someone else, needs a sign-in of their own on the visit they are on.
  useEffect(() => {
    if (status !== LoginStatus.LOGGED_IN) pokerSignedInVisit.current = null;
  }, [status]);

  useEffect(() => {
    if (!hasPokerWidget || status !== LoginStatus.LOGGED_IN || !currencyResolved || !scriptsLoaded) return;
    if (pokerSignedInVisit.current === pokerVisit || !document.getElementById(getWidgetSlotDomId(WIDGET_SLOT_IDS.POKER__PLAY))) return;
    pokerSignedInVisit.current = pokerVisit;
    let ignore = false;
    let done = false;

    const signInPoker = async (): Promise<void> => {
      try {
        const authentications = await getContainer().getUserService().widgetsAuthenticate(activeCurrencyRef.current, POKER_WIDGET_NAME_ID);
        if (!ignore) signInWidgets(authentications);
      } catch (error) {
        if (!ignore) console.error("Poker sign-in failed:", error);
      } finally {
        done = true;
      }
    };
    signInPoker();

    // A token that arrives after a logout or a later visit is dropped; a sign-in cut short within the same visit
    // is tried again when the effect next runs.
    return () => {
      ignore = true;
      if (!done && pokerSignedInVisit.current === pokerVisit) pokerSignedInVisit.current = null;
    };
  }, [hasPokerWidget, status, currencyResolved, scriptsLoaded, pokerVisit]);
};
