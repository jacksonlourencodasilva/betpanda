import { Settings } from "../http/protocol";

// Email verification is a query-string user modal over home, not a route of its own. Spelled out
// rather than built from the modal's PATH enum so this helper does not pull the modal tree in.
export const VERIFY_EMAIL_MODAL_ADDRESS = "/?type=verify&modal=user";

const EXCLUDED_PATHS = ["/playnow/resetpassword", "/playnow/recover", "/profile/2fa", "/register", "/choose-screen-name", "/playnow", "/casino/exit", "/app"];
const isExcludedPath = (path: string) => {
  const excluded = EXCLUDED_PATHS.some((p) => path.startsWith(p));
  return excluded;
};
const getPreviousPath = (paths?: string[], currentPath?: string) => {
  if (!currentPath || !paths || paths.length == 0) {
    return undefined;
  }

  return paths.find((p) => p != currentPath && !isExcludedPath(p));
};

export const getPreviousLoggedInPath = (paths?: string[], currentPath?: string) => {
  let path = getPreviousPath(paths, currentPath);
  if (path) {
    if (path.endsWith("/fun")) {
      path = path.replace("/fun", "/real");
    }
    return path;
  }
};

export const getLoggedInRedirect = (
  settings: Settings,
  emailVerified = false,
  previousPaths?: string[],
  currentPath?: string,
  phoneNumberVerified = false,
): string => {
  const lastProductUsed = localStorage.getItem("lastProductUsed");

  // Verifying either channel satisfies the requirement; a phone-only user has no email to verify.
  if (settings.requireUserChannelVerification && !emailVerified && !phoneNumberVerified) {
    return VERIFY_EMAIL_MODAL_ADDRESS;
  }

  const path = getPreviousLoggedInPath(previousPaths, currentPath);

  if (path) {
    return path;
  }

  if ((lastProductUsed === null || lastProductUsed.length === 0) && settings && settings.loginRedirectUrl && settings.loginRedirectUrl.length > 0) {
    if (settings.loginRedirectUrl === "/poker" && settings.pokerEnabled) {
      if (settings.startPokerOnOpen) {
        return "/";
      }
      return "/poker";
    } else if (settings.loginRedirectUrl === "/casino" && settings.casinoEnabled) {
      return "/casino";
    } else if (settings.loginRedirectUrl === "/sportsbook" && settings.sportsbookEnabled) {
      return "/sportsbook";
    } else if (settings.loginRedirectUrl === "/racing" && settings.racingEnabled) {
      return "/racing";
    } else if (settings.loginRedirectUrl === "/originals" && settings.originalsEnabled) {
      return "/originals";
    } else {
      return "/";
    }
  } else {
    if (lastProductUsed === "poker" && settings.pokerEnabled) {
      if (settings.startPokerOnOpen) {
        return "/";
      }
      return "/poker";
    } else if (lastProductUsed === "casino" && settings.casinoEnabled) {
      return "/casino";
    } else if (lastProductUsed === "sportsbook" && settings.sportsbookEnabled) {
      return "/sportsbook";
    } else if (lastProductUsed === "racing" && settings.racingEnabled) {
      return "/racing";
    } else if (lastProductUsed === "originals" && settings.originalsEnabled) {
      return "/originals";
    } else {
      return "/";
    }
  }
};

export default getLoggedInRedirect;
