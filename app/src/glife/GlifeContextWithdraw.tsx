import type { ReactNode } from "react";
import { useSelector } from "react-redux";
import { AppContext, AppMode } from "../http/protocol";
import { t } from "../i18n";
import { AppState } from "../RootReducer";
import { getAppContext } from "../selectors/settings-selectors";
import { BrandA } from "../ui/buttons/buttons";
import { IS_DEV_ENV } from "../utils/utils";

const MINI_PROGRAM_APP_ID = "2170020209617595";
const GLIFE_APP_LINK = `https://gcash${IS_DEV_ENV ? "dev" : "app"}.page.link/?link=https://gcash.splashscreen/?redirect%3Dgcash%3A%2F%2Fcom.mynt.gcash%2Fapp%2F006300121300%3FappId%253D${MINI_PROGRAM_APP_ID}`;

const GlifeContextWithdraw = ({ children }: { children: ReactNode }) => {
  const appContext = useSelector((app: AppState) => getAppContext(app));
  const appMode = useSelector((app: AppState) => app.user.appMode);
  const forceBackToGlifeButton = appContext === AppContext.GLIFE && appMode !== AppMode.EMBEDDED;

  if (forceBackToGlifeButton) {
    return (
      <div className="p-5 withdraw-cta-container">
        <p>{t("glife.withdraw.cta-info")}</p>
        <BrandA
          href={GLIFE_APP_LINK}
          className={"btn btn-cta large"}
        >
          {t("glife.withdraw.cta-button")}
        </BrandA>
      </div>
    );
  }

  return <>{children}</>;
};

export default GlifeContextWithdraw;
