import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import InnerPage from "../layout/InnerPage";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import { getLoggedIn } from "../selectors/user-selectors";
import LoginForm from "../ui/LoginForm";
import { BrandLogo } from "../ui/navigation/BrandLogo";
import "./MayaMiniAppLogin.scss";

const MayaMiniAppLogin = () => {
  const dispatch = useDispatch();
  const history = useHistory();
  const isLoggedIn = useSelector(getLoggedIn);
  const global = useSelector((app: AppState) => app.contentful.global);
  const loginRedirectUrl = getContainer().getSettingsService().settingsData?.loginRedirectUrl;
  const activeLocale = getContainer().getSettingsService().getActiveLocale().code;

  useEffect(() => {
    if (global != null) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchAndParseContent(ContentModelName.GLOBAL, activeLocale) as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      history.replace(loginRedirectUrl ?? "/");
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
        <div style={{ fontSize: ".8rem", fontWeight: "bold", marginBottom: "2rem" }}>{t("mayaminiapp.login-page.description")}</div>
        <LoginForm
          disableInputEmail
          disableInputPhone
        />
      </InnerPage>
    </Root>
  );
};

export default MayaMiniAppLogin;
