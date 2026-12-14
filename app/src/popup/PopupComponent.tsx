import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Modal from "react-bootstrap/Modal";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { ContentStatus } from "../contenful/ContentfulReducer";
import { ContentModelName, ImageObject, Popup } from "../contenful/types";
import { AppMode } from "../http/protocol";
import { AppState } from "../RootReducer";
import { getPopupManager, getStatusForContent, isAppPopupEnabledForDevice } from "../selectors/content-selectors";
import { getLoggedIn, isUserInfoLoaded } from "../selectors/user-selectors";
import AppInstallPopUp from "../ui/AppInstallPopUp";
import { detectDeviceOS, usePrevious } from "../user/ui/utils";
import "./PromotePopupComponent.scss";
import { setPopupStatus } from "./PopupActions";
import { PopupStatus } from "./PopupReducer";
import { t } from "../i18n";
import { createPopupMarkdownComponents } from "./popupMarkdownRenderers";
import { shouldShowAppInstallPopup, shouldShowLoginPopup, shouldShowVisitPopup, savePopupClosed } from "./popupUtils";
import { markPopupShown, clearShownPopup } from "./PopupActions";
import { PATH } from "../onboardingpage/modalview/UserModalController";
import { getPathType } from "../onboardingpage/modalview/utils";

interface ContentfulImage {
  src?: string;
  width: string;
  height?: string;
}
const toImage = (img?: ImageObject): ContentfulImage | undefined => {
  if (img?.fields?.file?.details) {
    return {
      src: img?.fields.file.url,
      height: img?.fields.file.details.height ?? "",
      width: img?.fields.file.details.width ?? "",
    };
  }
};
const PromotionPopup = (props: { popup: Popup; disableOutsideClick?: boolean; onClose: () => void }) => {
  const popup: Popup = props.popup;
  const imageRedirect = popup.imageRedirect;
  const img: ContentfulImage | undefined = toImage(popup.image);
  const hasTextContent = popup.text && popup.text.trim().length > 0;

  const markdownComponents = useMemo(() => createPopupMarkdownComponents(props.onClose), [props.onClose]);

  const handleClose = props.disableOutsideClick ? undefined : props.onClose;

  return (
    <Modal
      show={true}
      onHide={() => handleClose?.()}
      aria-labelledby="contained-modal-title-vcenter"
      className={`promoteModalDialog popup-id${popup.id ? popup.id : ""}`}
      size="lg"
      backdrop={props.disableOutsideClick ? "static" : true}
      keyboard={!props.disableOutsideClick}
    >
      <Modal.Header
        closeButton={!props.disableOutsideClick}
        className="promoteModalHead"
      >
        <Modal.Title
          id="contained-modal-title-vcenter"
          className="promoteModalTitle"
        >
          {popup.header}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="promoteModalBody">
        {hasTextContent && (
          <Markdown
            className="promoteModalText"
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
            // eslint-disable-next-line react/no-children-prop
            children={popup.text}
          />
        )}
        {img && (
          <div
            className="imageWrap"
            onClick={() => {
              return handleClose?.();
            }}
          >
            {imageRedirect ? (
              <Link
                to={imageRedirect}
                onClick={() => handleClose?.()}
              >
                <img
                  alt="popup"
                  src={img.src}
                  width={img.width}
                  height={"200"}
                />
              </Link>
            ) : (
              <img
                alt="popup"
                src={img.src}
                width={img.width}
                height={img.height}
              />
            )}
          </div>
        )}
        {props.disableOutsideClick && (
          <div className={"d-flex justify-content-center"}>
            <button
              className={"btn btn-cta register-link small fixed-menu-btn topmenu"}
              onClick={props.onClose}
            >
              {t("popup.iAgree", undefined, "I Agree!")}
            </button>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

export const PopupComponent = () => {
  const dispatch = useDispatch();
  const status = useSelector((state: AppState) => state.popup.popupStatus);
  const shownPopups = useSelector((state: AppState) => state.popup.shownPopups);
  const [loggedOutReady, setLoggedOutReady] = useState(false);
  const location = useLocation();
  const [loggedInReady, setLoggedInReady] = useState(false);
  const appMode = useSelector((appState: AppState) => appState.user.appMode);
  const settings = useSelector((app: AppState) => app.settings.settings);
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const userInfoLoaded = useSelector((app: AppState) => isUserInfoLoaded(app));
  const popup = useSelector((app: AppState) => getPopupManager(app));
  const popupContentLoaded = useSelector((app: AppState) => getStatusForContent(app, ContentModelName.POPUPMANAGER));

  // Track if popup has been checked/processed for the current login state
  // Use a ref to persist across component remounts (route navigation) but reset when login state changes
  const popupCheckedRef = useRef(false);

  const appPopupEnabled: boolean | undefined = useSelector((app: AppState) => isAppPopupEnabledForDevice(app, detectDeviceOS()));
  const hasModalOpen = new URLSearchParams(location.search).has("type");

  const handleVisitPopupClose = useCallback(() => {
    if (popup?.visit) {
      savePopupClosed(popup.visit, "visitPopup", (popupId) => {
        dispatch(markPopupShown(popupId, "visit"));
      });
    }
    dispatch(setPopupStatus(PopupStatus.HIDDEN));
  }, [popup?.visit, dispatch]);

  const handleLoginPopupClose = useCallback(() => {
    if (popup?.login) {
      savePopupClosed(popup.login, "loginPopup", (popupId) => {
        dispatch(markPopupShown(popupId, "login"));
      });
    }
    dispatch(setPopupStatus(PopupStatus.HIDDEN));
  }, [popup?.login, dispatch]);

  const close = useCallback(() => {
    dispatch(setPopupStatus(PopupStatus.HIDDEN));
  }, [dispatch]);

  const prevUserInfoLoaded = usePrevious(userInfoLoaded);
  const prevLoggedOutReady = usePrevious(loggedOutReady);
  const prevLoggedInReady = usePrevious(loggedInReady);
  const prevLoggedIn = usePrevious(loggedIn);

  const isContentLoaded = () => {
    return popupContentLoaded != ContentStatus.IN_PROGRESS && popupContentLoaded != ContentStatus.NONE;
  };

  // Reset popup check ref and ready states when login state changes (logged out -> logged in or vice versa)
  // This allows popup checks to run again after login/logout transitions
  // Also clear shown popup state for the new login state to allow fresh popup checks
  useEffect(() => {
    if (prevLoggedIn !== undefined && prevLoggedIn !== loggedIn) {
      popupCheckedRef.current = false;
      // Clear shown popup state for the new login state (allows fresh popup checks for showOnlyOnce=false)
      if (loggedIn) {
        dispatch(clearShownPopup("login"));
        setLoggedOutReady(false);
        // loggedInReady will be set by the next useEffect when userInfoLoaded and content are ready
      } else {
        dispatch(clearShownPopup("visit"));
        setLoggedInReady(false);
        // loggedOutReady will be set by the next useEffect when userInfoLoaded and content are ready
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedIn, prevLoggedIn, dispatch]);

  useEffect(() => {
    if (userInfoLoaded && isContentLoaded()) {
      if (loggedIn) {
        setLoggedInReady(true);
      } else {
        setLoggedOutReady(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfoLoaded, loggedIn, popupContentLoaded, prevUserInfoLoaded]);

  //logged in - check when loggedInReady changes from false to true (initial load or after login)
  useEffect(() => {
    if (loggedInReady && !prevLoggedInReady && !popupCheckedRef.current) {
      // Only show login popup for logged-in users
      // Pass shown popup ID from Redux state for showOnlyOnce=false check
      if (appMode === AppMode.NONE && appPopupEnabled && shouldShowAppInstallPopup(settings)) {
        dispatch(setPopupStatus(PopupStatus.APP_INSTALL));
      } else if (shouldShowLoginPopup(popup?.login, shownPopups.login)) {
        dispatch(setPopupStatus(PopupStatus.PROMOTION_LOGGED_IN));
      } else {
        dispatch(setPopupStatus(PopupStatus.IN_ACTIVE));
      }
      popupCheckedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedInReady, prevLoggedInReady, shownPopups.login]);

  //logged out - check when loggedOutReady changes from false to true (initial load or after logout)
  useEffect(() => {
    if (loggedOutReady && !prevLoggedOutReady && !popupCheckedRef.current) {
      // Only show visit popup for non-logged-in users
      // Pass shown popup ID from Redux state for showOnlyOnce=false check
      if (shouldShowVisitPopup(popup?.visit, shownPopups.visit)) {
        dispatch(setPopupStatus(PopupStatus.PROMOTION_VISIT));
        popupCheckedRef.current = true;
      } else {
        dispatch(setPopupStatus(PopupStatus.IN_ACTIVE));
        popupCheckedRef.current = true;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedOutReady, prevLoggedOutReady, shownPopups.visit]);

  // Check if we're in a path that allows popups
  const inPromotionPopupPath = !(
    getPathType(location.search) === PATH.LOGIN ||
    getPathType(location.search) === PATH.REGISTRATION ||
    getPathType(location.search) === PATH.VERIFY_EMAIL ||
    getPathType(location.search) === PATH.REGISTER_SUCCESS ||
    getPathType(location.search) === PATH.TERMS_CONDITION ||
    getPathType(location.search) === PATH.RECOVER
  );

  if (popupContentLoaded != ContentStatus.SUCCESS) {
    return <></>;
  }

  return (
    <>
      {status === PopupStatus.PROMOTION_VISIT && popup?.visit && !hasModalOpen && inPromotionPopupPath && !loggedIn && (
        <PromotionPopup
          disableOutsideClick={popup.visit.disableOutsideClick ?? false}
          popup={popup.visit as Popup}
          onClose={handleVisitPopupClose}
        />
      )}
      {status === PopupStatus.PROMOTION_LOGGED_IN && popup?.login && !hasModalOpen && loggedIn && (
        <PromotionPopup
          disableOutsideClick={popup.login.disableOutsideClick ?? false}
          popup={popup.login as Popup}
          onClose={handleLoginPopupClose}
        />
      )}
      {status === PopupStatus.APP_INSTALL && !hasModalOpen && <AppInstallPopUp close={close} />}
    </>
  );
};
