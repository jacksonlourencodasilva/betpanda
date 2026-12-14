import { useHistory } from "react-router-dom";
import { t } from "../../../i18n";
import { PATH } from "../../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../../onboardingpage/modalview/utils";
import { useAppSelector } from "../../../RootReducer";
import LanguageMenu from "../../language/LanguageMenu";

/** The language menu and the login and registration buttons shown to a logged-out player. */
export function DesktopLoggedOutActions({ scrolled }: { scrolled: boolean }): JSX.Element {
  const history = useHistory();
  const userModal = useAppSelector((state) => state.user.modal);

  function openUserModal(type: PATH): void {
    setModalPath({ path: { type, modal: PATH.MODAL_TYPE }, history, options: userModal });
  }

  return (
    <div className="lngAndButtonWrap">
      <LanguageMenu
        scrolled={scrolled}
        inNavMenu={true}
      />
      <button
        className={"btn btn-secondary desktop-login small fixed-menu-btn topmenu"}
        data-testid="header-login-button"
        onClick={() => openUserModal(PATH.LOGIN)}
      >
        {t("account.login")}
      </button>
      <button
        className={"btn btn-cta register-link small fixed-menu-btn topmenu"}
        data-testid="header-register-button"
        onClick={() => openUserModal(PATH.REGISTRATION)}
      >
        {t("account.createAccount")}
      </button>
    </div>
  );
}
