import { useHistory } from "react-router-dom";
import { t } from "../../../i18n";
import { PATH } from "../../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../../onboardingpage/modalview/utils";
import { useAppSelector } from "../../../RootReducer";

/** The login and registration buttons shown to a logged-out player. */
export function MobileLoggedOutActions(): JSX.Element {
  const history = useHistory();
  const userModal = useAppSelector((state) => state.user.modal);

  function openUserModal(type: PATH): void {
    setModalPath({ path: { type, modal: PATH.MODAL_TYPE }, history, options: userModal });
  }

  return (
    <div className="lngAndButtonWrap">
      <button
        className={"btn btn-secondary small login-button fixed-menu-btn"}
        data-testid="mobile-header-login-button"
        onClick={() => openUserModal(PATH.LOGIN)}
      >
        {t("account.login")}
      </button>
      <button
        className={"btn btn-cta register-link small login-button fixed-menu-btn"}
        data-testid="mobile-header-register-button"
        onClick={() => openUserModal(PATH.REGISTRATION)}
      >
        {t("account.createAccount")}
      </button>
    </div>
  );
}
