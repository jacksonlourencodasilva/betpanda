import React, { useEffect, useRef, useState } from "react";
import { useHistory, useLocation } from "react-router";
import { consumeEvictionNotice } from "../../http/HttpService";
import { AppMode } from "../../http/protocol";
import { LoginStatus } from "../../http/Types";
import { t } from "../../i18n";
import { addToast } from "../../toasts/toasts";
import Page from "../../layout/Page";
import Root from "../../layout/Root";
import { useAppDispatch, useAppSelector } from "../../RootReducer";
import { setAppMode, tokenLogin } from "../../user/UserActions";
import { LoginError } from "../../user/UserReducer";
import { PATH } from "./UserModalController";
import { PathProps, setModalPath } from "./utils";
import "./OnboardingAppView.scss";

const openLoginModal = (history: PathProps["history"]): void => setModalPath({ path: { type: PATH.LOGIN, modal: PATH.MODAL_TYPE, mode: PATH.MODE }, history });

const OnboardingAppView = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const history = useHistory();

  const [pwaSignIn, setPwaSignIn] = useState(false);
  const tokenLoginFailureSeen = useRef(false);
  const loginModalOpenedForFailure = useRef(false);

  const user = useAppSelector((app) => app.user);
  const settings = useAppSelector((app) => app.settings.settings);

  useEffect(() => {
    // A session-eviction sign-out redirects here through a full page reload,
    // leaving its one-shot notice in storage; show it once on arrival.
    if (consumeEvictionNotice()) {
      addToast(
        () => {
          // Purely informational; a click just dismisses the toast.
        },
        t("session.signed-out-title", undefined, "Signed out"),
        t("session.signed-out-other-device", undefined, "You've been signed out because you signed in on another device."),
        undefined,
        6000,
      );
    }
  }, []);

  useEffect(() => {
    const existingMetaViewport: NodeListOf<HTMLMetaElement> = document.querySelectorAll('meta[name="viewport"]');
    existingMetaViewport.forEach((_, i) => {
      existingMetaViewport[i].remove();
    });

    const metaViewport = document.createElement("meta");
    metaViewport.content = "width=device-width, initial-scale=1, shrink-to-fit=no, maximum-scale=1, user-scalable=no";
    metaViewport.id = "viewport";
    metaViewport.name = "viewport";
    document.getElementsByTagName("head")[0].appendChild(metaViewport);

    let appMode;
    const explicitAppModeParam = new URLSearchParams(location.search).get("appMode");
    const explicitAppMode = AppMode[explicitAppModeParam as keyof typeof AppMode];

    if (explicitAppMode) {
      appMode = explicitAppMode;
    } else {
      appMode = AppMode.PWA;
    }
    dispatch(setAppMode(appMode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const salt = localStorage.getItem("salt");
    if (token && salt) {
      setPwaSignIn(true);
      dispatch(tokenLogin({ token: token, secret: salt }));
    } else {
      setPwaSignIn(false);
      openLoginModal(history);
    }
  }, [dispatch, history]);

  const tokenLoginFailed = user.status === LoginStatus.LOGIN_ERROR && user.loginError === LoginError.INVALID_TOKEN;
  const loggedIn = !!user.user?.loggedIn;
  const userInfoPending = !!user.userInfoPending;

  useEffect(() => {
    // The boot session restore runs alongside the token login; until it settles the player may still turn out to be
    // authenticated, so the loader stays up instead of flashing the login modal at a logged-in player. An anonymous
    // restore resets the login status, so the failure is latched rather than read live. The modal's own user-info
    // fetch toggles the pending flag again, hence the once-per-mount guard.
    if (tokenLoginFailed) {
      tokenLoginFailureSeen.current = true;
    }
    if (tokenLoginFailureSeen.current && !loggedIn && !userInfoPending && !loginModalOpenedForFailure.current) {
      loginModalOpenedForFailure.current = true;
      setPwaSignIn(false);
      openLoginModal(history);
    }
  }, [tokenLoginFailed, loggedIn, userInfoPending, history]);

  if (loggedIn) {
    const defaultPath = settings?.loginRedirectUrl ? settings?.loginRedirectUrl : "/casino";
    const prevPath = localStorage.getItem("LAST_VISITED_ROUTE");
    if (prevPath === null) {
      history.push(defaultPath);
    } else {
      try {
        history.push(prevPath);
      } catch {
        // history decodes the path again, so a stored path with a bare "%" throws URIError; left in place it would blank every relaunch.
        localStorage.removeItem("LAST_VISITED_ROUTE");
        history.push(defaultPath);
      }
    }
  }

  if (pwaSignIn) {
    return (
      <div>
        <Root>
          <Page>
            <div className={"onboardingPageContainer appOnboardingPage"}>
              <div className={"onboardingPageWrapper"}>
                <div
                  id="jsLoader"
                  className="js-loader"
                >
                  {/* .js-loader centres a single grid item; two direct children would each get half the viewport. */}
                  <div className="signing-in-loader">
                    <img
                      src={window.GLOBAL_LOADER_IMAGE || "/preloader.png"}
                      id="site-loader"
                      width={window.GLOBAL_LOADER_WIDTH || "64px"}
                      alt="loading spinner"
                    />
                    <h5>{t("account.signing_in")}</h5>
                  </div>
                </div>
              </div>
            </div>
          </Page>
        </Root>
      </div>
    );
  }

  return (
    <Root>
      <Page>
        <div></div>
      </Page>
    </Root>
  );
};

export default OnboardingAppView;
