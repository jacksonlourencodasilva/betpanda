import React from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Panel, StyledText } from "../../contenful/types";
import { AppState } from "../../RootReducer";
import { StyledTextComponent } from "./HeroBannerTwoColumnsComponent";
import PanelSectionJackpotBanner from "./PanelSectionJackpotBanner";
import Image from "../../core/ui/atoms/Image/Image";

interface Props {
  loggedIn: boolean | undefined;
  id: string | undefined;
  itemLength: number | undefined;
  panels: Panel[];
  sectionClassName: string | undefined;
  renderNavigate: React.ReactNode;
}
type OptionalLinkProps = { children: React.ReactNode; to?: string; className?: string };
const OptionalLink = (props: OptionalLinkProps) => {
  if (props.to) {
    return (
      <Link
        to={props.to}
        className={props.className}
      >
        {props.children}
      </Link>
    );
  } else {
    return <a className={props.className}>{props.children}</a>;
  }
};
const PanelSectionFixedWidth: React.FC<Props> = (props: Props) => {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  return (
    <>
      <div className={`panel-section fixed-width ${props.sectionClassName}`}>
        {!isMobile && <div className={`panel-navigate fixed-width`}>{props.renderNavigate}</div>}
        <div className={`container-fixed-width ${isMobile ? "mobile" : "desktop"}`}>
          <div
            className={`panel-wrapper ${isMobile ? "mobile" : "desktop"}`}
            id={`${props.id}`}
            data-items-init={props.itemLength}
            // eslint-disable-next-line react/no-unknown-property
            slide-active={0}
            data-auto="true"
          >
            {props.panels &&
              props.panels.map((panel: Panel, idx: number) => {
                return (
                  <OptionalLink
                    key={idx}
                    to={panel.linkTo}
                    className={`panel-card ${panel.cssClassName ? panel.cssClassName : ""} ${panel.linkTo ? "link-to" : "no-link"} ${isMobile ? "mobile" : "desktop"} ${panel._id ? panel._id : ""}`}
                  >
                    <div
                      className={`panel-inner`}
                      style={{ backgroundImage: `${panel.backgroundGradient}` }}
                    >
                      {panel.backgroundImage?.fields?.file?.url && (
                        <Image
                          src={panel.backgroundImage?.fields?.file?.url}
                          alt={`${panel.name ? panel.name : ""}`}
                          className="panel-inner__background-image"
                          width={panel.backgroundImage?.fields?.file?.details?.image?.width}
                          height={panel.backgroundImage?.fields?.file?.details?.image?.height}
                        />
                      )}
                      {panel.icon?.fields?.file && (
                        <div className={`icon-wrapper`}>
                          <Image
                            className="panel-icon"
                            src={`${panel.icon?.fields?.file?.url}`}
                            alt={`${panel.name ? panel.name : "panel-icon"}`}
                            width={panel.icon?.fields?.file?.details?.image?.width}
                            height={panel.icon?.fields?.file?.details?.image?.height}
                          />
                        </div>
                      )}
                      {panel.styledTexts && (
                        <div className={`text-wrapper`}>
                          {panel.styledTexts?.map((s: StyledText) => {
                            return (
                              <StyledTextComponent
                                st={s}
                                key={s._id}
                                loggedIn={props.loggedIn}
                              />
                            );
                          })}
                          {panel.jackpotId && <PanelSectionJackpotBanner panel={panel} />}
                        </div>
                      )}
                    </div>
                  </OptionalLink>
                );
              })}
          </div>
        </div>
        {!isMobile && (
          <ul className={`splide-pagination`}>
            {props.panels.map((item: Panel, idx: number) => {
              return (
                <li key={idx}>
                  <button
                    className={`splide-pagination-page`}
                    type="button"
                  ></button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
};

export default PanelSectionFixedWidth;
