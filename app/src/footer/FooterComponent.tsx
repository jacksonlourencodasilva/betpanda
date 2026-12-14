import * as React from "react";
import "./styles/FooterComponent.scss";
import { FooterPayload, InfoPagePayload } from "../contenful/types";
import { AppContext, MenuPosition } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import { WindowSize } from "../settings/SettingsReducer";
import AppInstallComponent from "../ui/AppInstallComponent";
import LanguageMenu from "../ui/language/LanguageMenu";
import FooterText from "./FooterText";
import FooterTextButton from "./FooterTextButton";
import ImageArea from "./ImageArea";

interface Props {
  windowSize: number;
  footer: FooterPayload;
  onClick: (nameId: string) => void;
  loggedIn: boolean;
  position?: MenuPosition;
  appContext?: AppContext;
}

export const FooterComponent = ({ windowSize, footer, onClick, loggedIn, position, appContext }: Props): React.ReactElement => {
  const locales = getContainer().getSettingsService().getLocalesData();

  const renderLinks = (list: Array<InfoPagePayload> | undefined, highlight: boolean): React.ReactElement | null => {
    if (!list) {
      return null;
    }
    return (
      <div className={"footer-row"}>
        {list
          .filter((item) => !!(item?.id || item?.nameId))
          .map((item: InfoPagePayload) => (
            <FooterTextButton
              key={item?.nameId ?? item?.id}
              nameId={item?.nameId ?? item?.id}
              highlight={highlight}
              onClick={onClick}
              title={item?.nameId ?? t("footer.untitled-link", undefined, "Info")}
            />
          ))}
      </div>
    );
  };

  const showLanguageMenu = position == MenuPosition.ABSOLUTE && loggedIn && locales && locales.length > 1;

  return (
    <footer className={"footer-container"}>
      <div className={"linkContainer"}>
        {showLanguageMenu && windowSize > WindowSize.WIDTH_XS ? (
          <div className={"languageWrapper hide-in-context"}>
            <LanguageMenu inNavMenu={false} />
          </div>
        ) : null}
        <div className={"appIconWrap"}>
          <div className={"footer-row"}>{appContext != AppContext.GLIFE && <AppInstallComponent />}</div>
        </div>
        <div className={"linkWrap"}>
          {renderLinks(footer?.infoPagesHighlighted, true)}
          {renderLinks(footer?.infoPages, false)}
        </div>
        {showLanguageMenu && windowSize == WindowSize.WIDTH_XS ? (
          <div className={"languageWrapper"}>
            <LanguageMenu inNavMenu={false} />
          </div>
        ) : null}
        {footer?.text && <FooterText footer={footer} />}
        {footer?.images && <ImageArea footer={footer} />}
      </div>
      {footer?.dynamicContent && (
        <div className="footer-dynamic-content">
          <DynamicContentView
            dynamicContent={footer?.dynamicContent}
            loggedIn={loggedIn}
            isFooter={true}
          />
        </div>
      )}
    </footer>
  );
};

export default FooterComponent;
