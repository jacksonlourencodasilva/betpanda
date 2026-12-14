import { GlobalPayload } from "../../contenful/types";
import { AppMode } from "../../http/protocol";
import { t } from "../../i18n";
import { getContainer } from "../../ioc/IOCSetup";
import { useAppSelector } from "../../RootReducer";
import { getIsGlifeContext } from "../../selectors/settings-selectors";
import { getAppMode } from "../../selectors/user-selectors";

interface BrandLogoProps {
  global: GlobalPayload;
  showMobileLogo?: boolean;
}

/**
 * The operator's brand logo from the CMS Global content.
 * Precedence: the app-mode logo in the embedded Glife app, then `mobileLogo` when `showMobileLogo` is set,
 * otherwise both `logoDark` and `logo`, which skins toggle with the dark-logo / light-logo classes.
 */
export const BrandLogo = ({ global, showMobileLogo }: BrandLogoProps) => {
  const isEmbeddedAppMode = useAppSelector(getAppMode) === AppMode.EMBEDDED;
  const isGlifeContext = useAppSelector(getIsGlifeContext);
  const alt = global.brandName?.trim() || t("navmenu.brand-logo-alt", undefined, "logo");

  const appModeLogo = getContainer().getSettingsService().getAppModeLogo();
  if (isGlifeContext && isEmbeddedAppMode && appModeLogo) {
    return (
      <img
        alt={alt}
        className={"logo light-logo"}
        src={appModeLogo}
      />
    );
  }

  const mobileLogoUrl = global.mobileLogo?.fields?.file?.url;
  if (showMobileLogo && mobileLogoUrl) {
    // Without the shared "logo" class, so header and skin rules that size .logo do not stretch it.
    return (
      <img
        alt={alt}
        className={"mobile-logo"}
        src={mobileLogoUrl}
      />
    );
  }

  const logoDarkUrl = global.logoDark?.fields?.file?.url;
  const logoUrl = global.logo?.fields?.file?.url;
  return (
    <>
      {logoDarkUrl && (
        <img
          alt={alt}
          className={"logo dark-logo"}
          src={logoDarkUrl}
        />
      )}
      {logoUrl && (
        <img
          alt={alt}
          className={"logo light-logo"}
          src={logoUrl}
        />
      )}
    </>
  );
};
