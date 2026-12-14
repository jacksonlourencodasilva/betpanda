import * as React from "react";
import { ImageObject, OnboardingPagePayload } from "../../contenful/types";
import { ResetPasswordStatus } from "../../http/Types";
import { t } from "../../i18n";
import Page from "../../layout/Page";
import Root from "../../layout/Root";
import "./styles/ResetPasswordPage.scss";
import Title from "../../layout/Title";
import "../../user/ui/styles/RegisterForm.scss";
import { AppState } from "../../RootReducer";
import { BrandA } from "../../ui/buttons/buttons";
import ResetPasswordForm from "../../user/ui/ResetPasswordForm";
import { useSelector } from "react-redux";

interface ResetPasswordParams {
  address?: string;
  token?: string;
}

interface Props {
  goToLogin: () => void;
  params: ResetPasswordParams;
  page: OnboardingPagePayload;
  animate: boolean;
  logo: ImageObject;
  resetPasswordStatus?: ResetPasswordStatus;
}

interface SentProps {
  text: string;
  goTo: () => void;
}

const Sent = (props: SentProps) => {
  return (
    <div className={"buttonContainer"}>
      <BrandA
        className={"btn btn-cta full-width large"}
        onClick={props.goTo}
      >
        {t("account.login")}
      </BrandA>
    </div>
  );
};

const ResetPasswordPageComponent: React.FC<Props> = ({ goToLogin, params, resetPasswordStatus }) => {
  const address = useSelector((app: AppState) => params.address ?? app.user.resetPasswordAddress);
  const newParams = { ...params, address: address || "", token: params.token || "" };

  let titleText;

  if (resetPasswordStatus === ResetPasswordStatus.SENT) {
    titleText = t("onboardingPage.resetPasswordText");
  } else if (params.token) {
    titleText = t("onboardingPage.resetPasswordTitle");
  } else {
    titleText = t("onboardingPage.resetPasswordWithCodeTitle");
  }

  return (
    <Root>
      <Page>
        <div className={"reset-password-page-container"}>
          <div
            style={{ width: "30rem" }}
            className={"pageWrapper"}
          >
            <Title
              animate={true}
              title={titleText}
            />
            {resetPasswordStatus && resetPasswordStatus === ResetPasswordStatus.SENT ? (
              <Sent
                text={t("onboardingPage.resetPasswordText")}
                goTo={goToLogin}
              />
            ) : (
              <div className={"formWrapper"}>
                <div className={"register-form-container"}>
                  <ResetPasswordForm params={newParams} />
                </div>
              </div>
            )}
          </div>
        </div>
      </Page>
    </Root>
  );
};

export default ResetPasswordPageComponent;
