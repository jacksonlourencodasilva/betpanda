import { useSelector } from "react-redux";
import { MaintenanceCategory, MaintenanceWindow } from "./http/protocol";
import { t } from "./i18n";
import Page from "./layout/Page";
import { AppState } from "./RootReducer";
import { getMaintenanceAnnounceForCategory } from "./selectors/settings-selectors";
import { formatDate, fromNow } from "./utils/date";

export const ProductMaintenance = (props: { mw: MaintenanceWindow }) => {
  return (
    <Page>
      <div className={"maintenance-container"}>
        <div className={"alert alert-danger"}>
          <h4 className={"alert-heading"}>{t("maintenance." + props.mw.category + ".title")}</h4>
          {t("maintenance." + props.mw.category + ".message")}
        </div>
      </div>
    </Page>
  );
};

export const ProductMaintenanceAnnounced = (props: { category: MaintenanceCategory }) => {
  const mw = useSelector((app: AppState) => getMaintenanceAnnounceForCategory(app, props.category));
  if (!mw) {
    return <></>;
  }
  const start = fromNow(mw?.start) + " (" + formatDate(mw?.start) + ")";
  return (
    <div className={"container product-maintenance-container"}>
      <div className={"row"}>
        <div className={"col-12"}>
          <div className={"alert alert-warning"}>{t("maintenance." + mw.category + ".announcement", { start: start })}</div>
        </div>
      </div>
    </div>
  );
};
