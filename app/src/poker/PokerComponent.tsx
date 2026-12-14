import * as React from "react";
import { PokerPagePayload } from "../contenful/types";
import PromotionContent from "./PromotionContent";
import Page from "../layout/Page";
import Root from "../layout/Root";
import "./styles/PokerComponent.scss";
import { Settings } from "../http/protocol";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";

interface Props {
  loggedIn: boolean;
  pokerPage: PokerPagePayload;
  imgSrc?: string;
  settings?: Settings;
  onClickPlayPoker: () => void;
  onClickDeposit: () => void;
  depositButtonTitle: string;
  buttonTitle: string;
}

const PokerComponent: React.FC<Props> = ({ pokerPage, imgSrc, loggedIn, settings, onClickPlayPoker, onClickDeposit, depositButtonTitle, buttonTitle }) => {
  return (
    <Root>
      <Page>
        {settings && settings.pokerEnabled ? (
          <React.Fragment>
            <div className={"pokerContainer"}>
              <img
                alt="poker"
                src={imgSrc}
              />
              <div className={"pokerContent"}>
                <div className={"ContentWrapper"}>
                  <PromotionContent
                    depositButtonTitle={depositButtonTitle}
                    onClickPlayPoker={onClickPlayPoker}
                    onClickDeposit={onClickDeposit}
                    loggedIn={loggedIn}
                    promotionType={pokerPage.promotionType}
                    promotion={pokerPage.promotion}
                    promotionTime={pokerPage.promotionTime}
                    buttonTitle={buttonTitle}
                  />
                </div>
              </div>
            </div>
            <DynamicContentView
              dynamicContent={pokerPage.dynamicContent}
              loggedIn={loggedIn}
            />
          </React.Fragment>
        ) : null}
      </Page>
    </Root>
  );
};

export default PokerComponent;
