import MobileDetect from "mobile-detect";

export class Device {
  // Callers may ask once per item in a long list, which would otherwise re-parse the same
  // user agent thousands of times. mobile-detect tells phone from tablet for generic Android
  // agents by the screen's smaller side, so the key includes the screen size too.
  private static detector?: MobileDetect;
  private static detectedUserAgent?: string;
  private static detectedScreenWidth?: number;
  private static detectedScreenHeight?: number;

  public static getMD(): MobileDetect {
    const userAgent = window.navigator.userAgent;
    const { width, height } = window.screen;
    if (
      Device.detector === undefined ||
      Device.detectedUserAgent !== userAgent ||
      Device.detectedScreenWidth !== width ||
      Device.detectedScreenHeight !== height
    ) {
      Device.detector = new MobileDetect(userAgent);
      Device.detectedUserAgent = userAgent;
      Device.detectedScreenWidth = width;
      Device.detectedScreenHeight = height;
    }
    return Device.detector;
  }
  public static isMobile(): boolean {
    if (Device.getMD().mobile() != null) {
      return true;
    }
    return false;
  }

  public static isTablet(): boolean {
    if (Device.getMD().tablet() != null) {
      return true;
    }
    return false;
  }

  public static isIOS(): boolean {
    if (Device.getMD().os() === "iOS") {
      return true;
    }
    return false;
  }

  public static isAndroid(): boolean {
    if (Device.getMD().os() === "AndroidOS") {
      return true;
    }
    return false;
  }

  public static isLandscape(): boolean {
    return window.matchMedia("(orientation: landscape)").matches;
  }

  public static isChromeForIOS(): boolean {
    if (Device.isIOS() && Device.getMD().userAgent() === "Chrome") {
      return true;
    }
    return false;
  }
}
