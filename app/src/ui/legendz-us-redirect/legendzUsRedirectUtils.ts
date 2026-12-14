// This is a stopgap solution to enable legendz redirect modal. This must be reimplemented with a long-term solution.
export const isLegendzHost = (hostname = window.location.hostname): boolean =>
  hostname.replace(/^www\./, "") === "legendz.io" || localStorage.getItem("legendz-redirect-modal") === hostname;

export const shouldShowLegendzRedirect = (blocked: boolean, countryCode: string, hostname?: string): boolean =>
  blocked && countryCode === "US" && isLegendzHost(hostname);
