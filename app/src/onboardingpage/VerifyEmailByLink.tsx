import React, { lazy, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router-dom";
import { AppState } from "../RootReducer";
import { getContainer } from "../ioc/IOCSetup";
import { setModalPath } from "./modalview/utils";
import { PATH } from "./modalview/UserModalController";
import { Modal, Button } from "react-bootstrap";
import "../landingpage/styles/LandingPage.scss";
import { t } from "../i18n";
const LandingPage = lazy(() => import("../landingpage/LandingPage"));

type VerificationStatus = "pending" | "verified" | "failed";

const VerifyEmailByLinkAccount: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const isLoggedIn = useSelector((app: AppState) => app.user.user?.loggedIn);
  const [status, setStatus] = useState<VerificationStatus>("pending");
  const handled = useRef(false);

  const goToLogin = () => {
    setStatus("pending");
    // A player who already has a session cannot be shown the login modal at all — auth modals are
    // suppressed and their parameters stripped in that state — so this has to lead somewhere real
    // rather than leave the button doing nothing.
    if (isLoggedIn) {
      history.push("/");
      return;
    }
    setModalPath({ path: { type: PATH.LOGIN, modal: PATH.MODAL_TYPE }, history });
  };

  const dismiss = () => {
    setStatus("pending");
    // Closing the modal in place would park the player on a bare /verifylink with no way back to
    // the message, and the spent code has no reason to stay in the address bar.
    history.push("/");
  };

  useEffect(() => {
    // Opening the login modal appends query parameters, so this effect re-runs with the code still
    // in the URL. The code is single-use, and spending it again would fail and replace the
    // confirmation with an error — so one link is handled per mount and later runs do nothing.
    if (handled.current) return;
    handled.current = true;

    const queryParams = new URLSearchParams(location.search);
    const userUid = queryParams.get("userUid");
    const code = queryParams.get("code");

    if (!userUid || !code) {
      setStatus("failed");
      return;
    }

    // The service is resolved here rather than in the component body so that the container's
    // identity cannot become a reactive input to this effect.
    //
    // Deliberately no cleanup flag: the latch above already allows one request per mount, so the
    // only thing a flag could discard is the answer to that request. A query string that changes
    // while it is in flight would then leave the player with no confirmation at all.
    getContainer()
      .getUserService()
      .verifyLinkCode(userUid, code)
      // Confirming the code grants no session, so there is no login state to read back and nothing
      // to persist. A rejection means the code was wrong or already spent; the player cannot tell
      // those apart and takes the same next step either way, so both give the one message.
      .then(() => setStatus("verified"))
      .catch(() => setStatus("failed"));
  }, [location.search]);

  const verified = status === "verified";

  return (
    <div>
      <LandingPage />
      <Modal
        show={status !== "pending"}
        onHide={dismiss}
        backdrop="static"
        data-testid="verify-email-by-link-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {verified
              ? t("verifyEmailByLink.verified-title", undefined, "Email verified")
              : t("verifyEmailByLink.verification-failed-title", undefined, "Verification Failed")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            {verified
              ? t("verifyEmailByLink.verified-message", undefined, "Your email address is confirmed. Log in to continue.")
              : t(
                  "verifyEmailByLink.verification-failed-message",
                  undefined,
                  "This link can no longer be used. Log in and we will send you a new verification email.",
                )}
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="primary"
            onClick={goToLogin}
            data-testid="verify-email-by-link-log-in"
          >
            {t("verifyEmailByLink.log-in", undefined, "Log in")}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default VerifyEmailByLinkAccount;
