import React, { useRef } from "react";
import "./styles/PromotionContent.scss";
import { useSelector } from "react-redux";
import { withRouter } from "react-router";
import { RouteComponentProps } from "react-router-dom";
import { t } from "../i18n";
import { PATH } from "../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../onboardingpage/modalview/utils";
import { AppState } from "../RootReducer";
import { ColorPromotionText } from "../utils/ColorPromotionText";

interface Props extends RouteComponentProps {
  loggedIn: boolean;
  promotionType?: string;
  promotion?: string;
  promotionTime?: string;
  buttonTitle: string;
  onClickPlayPoker: () => void;
  onClickDeposit: () => void;
  depositButtonTitle: string;
}

const PromotionContent: React.FC<Props> = ({
  promotionType,
  promotion,
  promotionTime,
  buttonTitle,
  history,
  loggedIn,
  onClickPlayPoker,
  onClickDeposit,
  depositButtonTitle,
}) => {
  const titleText = useRef<HTMLDivElement>(null);
  const titleText2 = useRef<HTMLDivElement>(null);
  const userModal = useSelector((app: AppState) => app.user.modal);
  ColorPromotionText(promotion, titleText.current, "colorText");
  ColorPromotionText(promotionTime, titleText2.current, "colorText");
  return (
    <React.Fragment>
      <div className={"promotionWrap"}>
        {promotionType && <span className={"promotionType"}>{promotionType}</span>}
        {promotion && (
          <span
            ref={titleText}
            className={"promotion"}
          ></span>
        )}
        {promotionTime && (
          <span
            ref={titleText2}
            className={"promotionTime"}
          ></span>
        )}
        {loggedIn ? (
          <React.Fragment>
            <div className={"buttonWrap"}>
              <button
                className={"btn btn-primary full-width"}
                onClick={onClickPlayPoker}
              >
                <span>{buttonTitle}</span>
              </button>
            </div>
            <div className={"buttonWrap2"}>
              {global && (
                <button
                  className={"btn btn-cta full-width"}
                  onClick={onClickDeposit}
                >
                  <span>{depositButtonTitle}</span>
                </button>
              )}
            </div>
          </React.Fragment>
        ) : (
          <div className={"buttonWrap"}>
            <button
              className="btn btn-cta full-width register-link"
              onClick={() => {
                setModalPath({ path: { type: PATH.REGISTRATION, modal: PATH.MODAL_TYPE }, history: history, options: userModal });
              }}
            >
              {t("account.createAccount")}
            </button>
          </div>
        )}
      </div>
    </React.Fragment>
  );
};

export default withRouter<Props, React.ComponentType<Props>>(PromotionContent);
