import Cookies from "js-cookie";
import { UserService } from "../user/UserService";
import { HttpService } from "./HttpService";
import { normalizeReferringWebsite } from "./referrer";
import { setThirdPartyTrackingCookies, writeTrackingCookie } from "./thirdPartyTracking";

const AFFILIATE_TRACKER_CLICKED = "affiliateTrackerClicked";
const REFERRAL_TRACKER_CLICKED = "referral_tracker_clicked";

/** Keeps the URL's tracking parameters as cookies so registration can attribute the player. */
export async function setTrackingCookies(domain: string, httpService: HttpService, thirdPartyTrackingParams?: string): Promise<void> {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has("ref")) {
    const trackerValue = urlParams.get("ref");
    writeTrackingCookie("refcode", trackerValue, domain);

    try {
      if (Cookies.get(AFFILIATE_TRACKER_CLICKED) == undefined && trackerValue != null) {
        const userService = new UserService(httpService);

        userService.affiliateTrackerClicked(trackerValue).then(() => {
          Cookies.set(AFFILIATE_TRACKER_CLICKED, "true");
        });
      }
    } catch {
      // Error counting tracker
    }
  }

  if (urlParams.has("referral")) {
    const referralCode = urlParams.get("referral");
    writeTrackingCookie("referralCode", referralCode, domain);

    try {
      if (Cookies.get(REFERRAL_TRACKER_CLICKED) == undefined && referralCode != null) {
        const userService = new UserService(httpService);
        userService.referralTrackerClicked(referralCode).then(() => {
          Cookies.set(REFERRAL_TRACKER_CLICKED, "true");
        });
      }
    } catch {
      // Error counting referral
    }
  }
  if (urlParams.has("btag")) {
    const btag = urlParams.get("btag");
    writeTrackingCookie("btag", btag, domain);
  }
  if (urlParams.has("ca")) {
    const campaignValue = urlParams.get("ca");
    writeTrackingCookie("campaign", campaignValue, domain);
  }
  if (urlParams.has("ch")) {
    const channelValue = urlParams.get("ch");
    writeTrackingCookie("mchannel", channelValue, domain);
  }
  if (urlParams.has("src")) {
    const sourceValue = urlParams.get("src");
    writeTrackingCookie("src", sourceValue, domain);
  }
  if (urlParams.has("cur")) {
    const currency = urlParams.get("cur");
    writeTrackingCookie("cur", currency, domain);
  }

  const clickIdValue = urlParams.get("click_id") ?? urlParams.get("clickid");
  if (clickIdValue) {
    writeTrackingCookie("click_id", clickIdValue, domain);
  }

  setThirdPartyTrackingCookies(thirdPartyTrackingParams, window.location.search, domain);

  // First-touch capture of the referring website so it can flow into
  // Amplitude at registration. Never overwrite an existing value (first-touch),
  // and skip self-referrals (own domain / subdomains of it).
  if (Cookies.get("referringWebsite") == undefined) {
    const referringWebsite = normalizeReferringWebsite(document.referrer, window.location.hostname);
    if (referringWebsite != null) {
      writeTrackingCookie("referringWebsite", referringWebsite, domain);
    }
  }
}
