import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { getContainer } from "./ioc/IOCSetup";
import { updateCountry, updateJurisdiction, setCountryIsBlocked } from "./settings/SettingsActions";
import { isBot } from "./user/ui/utils";
import { shouldShowLegendzRedirect } from "./ui/legendz-us-redirect/legendzUsRedirectUtils";
import { LegendzUsRedirectModal } from "./ui/legendz-us-redirect/LegendzUsRedirectModal";

export const CountryBlock = () => {
  const dispatch = useDispatch();
  const [showLegendzModal, setShowLegendzModal] = useState(false);

  useEffect(() => {
    if (!isBot(navigator.userAgent)) {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get("skipGeoIpCheck") === "true" || localStorage.getItem("skipGeoIpCheck") != null) {
          localStorage.setItem("skipGeoIpCheck", "true");
        } else {
          getContainer()
            .getGeoIpService()
            .getCountryInfo()
            .then((info) => {
              localStorage.setItem("countryCode", info.countryCode || "");
              dispatch(updateJurisdiction(String(info.jurisdiction?.id || "")));
              const activeLocale = getContainer().getSettingsService().getActiveLocale();
              if (info.blocked && !window.location.pathname.startsWith(`/${activeLocale.code}/blocked`)) {
                // This is a stopgap solution to enable legendz redirect modal. This must be reimplemented with a long-term solution.
                if (shouldShowLegendzRedirect(info.blocked, info.countryCode || "")) {
                  dispatch(setCountryIsBlocked(true));
                  setShowLegendzModal(true);
                } else {
                  window.history.replaceState(null, "", `/${activeLocale.code}/blocked/${info.countryName}`);
                  window.history.go();
                }
              } else if (info.countryCode) {
                dispatch(updateCountry(info.countryCode));
              }
            });
        }
      } catch (e) {
        // Error fetching geo ip
      }
    }
  }, [dispatch]);

  // This is a stopgap solution to enable legendz redirect modal. This must be reimplemented in with a long-term solution.
  if (showLegendzModal) {
    return <LegendzUsRedirectModal />;
  }

  return <></>;
};
