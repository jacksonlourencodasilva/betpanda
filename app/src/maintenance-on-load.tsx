import React from "react";
import { createRoot } from "react-dom/client";
import { HttpService } from "./http/HttpService";
import { MaintenancePage } from "./MaintenancePage";

export function maintenanceOnLoad(httpService: HttpService) {
  if (document.location.pathname.startsWith("/maintenance")) {
    document?.querySelector("#jsLoader")?.remove();
    const root = createRoot(document.getElementById("root") as HTMLElement);
    root.render(<MaintenancePage httpService={httpService} />);
    return;
  }
}
