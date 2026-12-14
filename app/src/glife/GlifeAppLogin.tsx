import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import GenericTextButton from "../layout/GenericTextButton";
import InnerPage from "../layout/InnerPage";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import { getLoggedIn } from "../selectors/user-selectors";
import LoginForm from "../ui/LoginForm";
import { BrandLogo } from "../ui/navigation/BrandLogo";
import useGlifeCommunication from "./useGlifeCommunication";

const RESET_PASSWORD_LINK = `${window.location.origin}/glife/reset-password`;

const GlifeAppLogin = () => {
  const dispatch = useDispatch();
  const history = useHistory();
  const isLoggedIn = useSelector(getLoggedIn);
  const global = useSelector((app: AppState) => app.contentful.global);
  const activeLocale = getContainer().getSettingsService().getActiveLocale().code;
  const { handleOpenExternalLink } = useGlifeCommunication();

  useEffect(() => {
    if (global != null) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchAndParseContent(ContentModelName.GLOBAL, activeLocale) as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      history.replace("/glife-landingpage");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  return (
    <Root>
      <InnerPage>
        <div
          className={"desktop-logo-container"}
          style={{ marginBottom: "2rem" }}
        >
          {global && <BrandLogo global={global} />}
        </div>
        <div style={{ fontSize: ".8rem", fontWeight: "bold", marginBottom: "2rem" }}>{t("glife.login-page.description")}</div>
        <LoginForm
          disableInputEmail
          disableInputPhone
        />
        <GenericTextButton
          style={{ display: "flex", justifyContent: "center", marginTop: "1rem" }}
          classname={"glife-app-reset"}
          onClick={() => handleOpenExternalLink(RESET_PASSWORD_LINK)}
          title={t("glife.login-page.resetPassword")}
        />
      </InnerPage>
    </Root>
  );
};

export default GlifeAppLogin;
