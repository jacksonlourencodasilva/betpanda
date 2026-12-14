import { useEffect } from "react";
import { HttpService } from "./http/HttpService";
import { MaintenanceAndServerTime } from "./http/protocol";
import "./Maintenance.scss";
export const MaintenancePage = ({ httpService }: { httpService: HttpService }) => {
  useEffect(() => {
    /**
     * Sends the player back to the app once the maintenance window is over. A failed poll keeps the player on
     * this page until the next one; letting the rejection escape would report every failed poll as a JS error.
     */
    const leaveWhenMaintenanceEnds = async () => {
      const maintenance = await httpService.get<MaintenanceAndServerTime>("/maintenance").catch(() => undefined);
      if (maintenance && !maintenance.maintenanceWindow?.enabled) {
        window.location.pathname = "/";
      }
    };
    leaveWhenMaintenanceEnds();
    const interval = setInterval(leaveWhenMaintenanceEnds, 30 * 1000);
    return () => {
      clearInterval(interval);
    };
  }, [httpService]);

  return (
    <div className={"maintenance-page"}>
      <h1>Maintenance in progress</h1>
      <p>We are currently performing scheduled maintenance. Please check back in a while</p>
    </div>
  );
};
