import React from "react";
import { ImageObject, LandingPagePayload } from "../contenful/types";
import Page from "../layout/Page";
import Root from "../layout/Root";
import BundlesLandingPage from "../storepage/BundlesLandingPage";
import BottomSection from "./BottomSection";
import Content from "./Content";
import "./styles/LandingPageComponent.scss";
import { DynamicContentView } from "./pagesection/DynamicContentView";
import { Settings } from "../http/protocol";
import PromotionArea from "./PromotionArea";
import { FadeInImage } from "../core/ui/molecules/FadeInImage/FadeInImage";
import { toFiniteNumber } from "../core/utils/number";

interface Props {
  landingpage: LandingPagePayload;
  imgSrc?: { url?: string; width?: number; height?: number };
  innerImgSrc?: { url?: string };
  settings?: Settings;
  loggedIn: boolean;
  pathPush?: string;
}
interface ImageType {
  url?: string;
  width?: number;
  height?: number;
}

const LandingPageComponent: React.FC<Props> = ({ loggedIn, landingpage, settings, pathPush }) => {
  const position = landingpage.bannerContentPosition && landingpage.bannerContentPosition[0];
  const signupForm = landingpage.bannerSignupForm;
  let className = "ContentWrapper";
  if ((position === "right" || position === "left") && signupForm) {
    className += " twoColumns";
  } else if (position === "left" && !signupForm) {
    className += " contentLeft";
  } else if (position === "right" && !signupForm) {
    className += " contentRight";
  }
  const toImage = (img: ImageObject) => {
    return {
      url: img?.fields?.file?.url,
      width: toFiniteNumber(img?.fields?.file?.details?.image?.width),
      height: toFiniteNumber(img?.fields?.file?.details?.image?.height),
    };
  };

  let backgroundImage: ImageType = {};
  let innerImage: ImageType = {};
  if (landingpage?.backgroundImage?.fields?.file?.url) {
    backgroundImage = toImage(landingpage?.backgroundImage);
  }
  if (landingpage?.innerImage?.fields?.file?.url) {
    innerImage = toImage(landingpage?.innerImage);
  }

  return (
    <Root>
      <Page>
        {(landingpage.content1 || backgroundImage?.url || innerImage?.url) && (
          <div className={"landingPageContainer"}>
            {backgroundImage && backgroundImage.url && (
              <FadeInImage
                alt="head background image"
                className="hero-bg"
                src={backgroundImage.url}
                width={backgroundImage.width}
                height={backgroundImage.height}
                lazy={false}
              />
            )}
            {innerImage && innerImage.url && (
              <div className="imageInnerContainer">
                <FadeInImage
                  src={innerImage.url}
                  className="imageInner"
                  alt="imageInner"
                  width={innerImage.width}
                  height={innerImage.height}
                  lazy={false}
                />
              </div>
            )}

            {landingpage.content1 && (
              <div className={"landingPageContent"}>
                <div className={className}>
                  <Content
                    loggedIn={loggedIn}
                    content1={landingpage.content1}
                    content2={landingpage.content2}
                    buttonTitle={landingpage.buttonTitle}
                    position={position}
                    signupForm={signupForm}
                    pathPush={pathPush}
                  />
                </div>
              </div>
            )}
          </div>
        )}
        <DynamicContentView
          dynamicContent={landingpage.dynamicContent}
          loggedIn={loggedIn}
        />
        {settings && settings.useStoreInsteadOfDeposit ? <BundlesLandingPage /> : null}
        <BottomSection
          loggedIn={loggedIn}
          landingpage={landingpage}
          classList="landingBottomSection"
        />
        {landingpage.promotionArea && <PromotionArea landingpage={landingpage} />}
      </Page>
    </Root>
  );
};

export default LandingPageComponent;
