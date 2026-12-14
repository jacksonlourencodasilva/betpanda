import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MaintenanceWindow } from "./http/protocol";
import { AppState } from "./RootReducer";
import { fetchMaintenance } from "./settings/SettingsActions";
import { formatDate, fromNow, hasPassed } from "./utils/date";
import "./Maintenance.scss";
import { getDateAsNumber } from "./user/ui/utils";
import { t } from "./i18n";

export const BottomNotification = (props: { text: string }) => {
  const [show, setShow] = useState(true);

  return (
    <div
      onClick={() => setShow(!show)}
      className={"bottom-notification " + (show ? "" : "hide")}
    >
      <div className={"content"}>
        <span className={"text"}>{props.text}</span>
      </div>
      <div className={"close-container"}>
        <span className={"material-icons"}>close</span>
      </div>
    </div>
  );
};

export const isAnnounced = (mw: MaintenanceWindow, serverTimeOffset?: number) => {
  const now = Date.now() - (serverTimeOffset ?? 0);
  const announceTime = getDateAsNumber(mw?.announceBeforeStart);
  if (announceTime) {
    return now > announceTime;
  }
  return false;
};
export const hasStarted = (mw: MaintenanceWindow, serverTimeOffset?: number) => {
  const now = Date.now() - (serverTimeOffset ?? 0);
  const startTime = getDateAsNumber(mw?.start);
  if (startTime) {
    return now > startTime;
  }
  return false;
};
export const Maintenance = () => {
  const dispatch = useDispatch();
  const maintenanceWindow = useSelector((app: AppState) => app.settings.maintenance);
  const serverTimeOffset = useSelector((app: AppState) => app.settings.serverTimeOffset);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(fetchMaintenance() as any);
    const interval = setInterval(
      () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dispatch(fetchMaintenance() as any);
      },
      5 * 60 * 1000,
    );
    return () => {
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (
    maintenanceWindow?.maintenanceWindow &&
    maintenanceWindow.maintenanceWindow.enabled &&
    isAnnounced(maintenanceWindow.maintenanceWindow, serverTimeOffset)
  ) {
    const start = maintenanceWindow.maintenanceWindow.start;
    const text = !hasPassed(start) ? t("maintenance.starts") : t("maintenance.started");
    return (
      <BottomNotification
        text={text + " " + fromNow(maintenanceWindow.maintenanceWindow?.start) + " (" + formatDate(maintenanceWindow.maintenanceWindow?.start) + ")"}
      />
    );
  } else if (maintenanceWindow) {
    const mw = maintenanceWindow?.productMaintenance?.find((mw) => mw.enabled && isAnnounced(mw, serverTimeOffset) && !hasStarted(mw, serverTimeOffset));
    if (mw) {
      const time = fromNow(mw?.start) + " (" + formatDate(mw?.start) + ")";
      return <BottomNotification text={t("maintenance." + mw.category + ".announcement", { start: time })} />;
    }
  }
  return <></>;
};
