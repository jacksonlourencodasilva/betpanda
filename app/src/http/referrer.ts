/**
 * Reduces a host to a clean bare host: lower-cased and with a single leading
 * `www.` removed. Other subdomains are preserved (`mail.google.com` stays as-is).
 * A leading dot — as found in cookie-domain strings such as `.nanoplatform.dev`
 * — is also stripped so own-domain values can be compared directly.
 */
function toBareHost(host: string): string {
  let bareHost = host.toLowerCase();
  if (bareHost.startsWith(".")) {
    bareHost = bareHost.slice(1);
  }
  if (bareHost.startsWith("www.")) {
    bareHost = bareHost.slice("www.".length);
  }
  return bareHost;
}

/**
 * Normalises a `document.referrer` value into a clean bare host suitable for the
 * first-touch `referringWebsite` cookie, or `null` when nothing should be captured.
 *
 * - Empty/malformed referrers return `null`.
 * - The scheme, path, and query are stripped; a single leading `www.` is dropped
 *   while other subdomains are kept (`https://www.google.com/x` → `google.com`,
 *   `https://mail.google.com/` → `mail.google.com`).
 * - Self-referrals return `null`: when the referrer host equals our own domain or
 *   is a subdomain of it. Other hosts (auth/payment providers, etc.) are captured.
 *
 * @param referrer - The raw `document.referrer` value.
 * @param ownDomain - Our own site domain; may arrive as a cookie-domain string
 *   such as `.nanoplatform.dev`. It is normalised the same way as the referrer host.
 * @returns The cleaned bare host, or `null` when nothing should be captured.
 */
export function normalizeReferringWebsite(referrer: string, ownDomain: string): string | null {
  if (!referrer) {
    return null;
  }

  let referrerHost: string;
  try {
    referrerHost = new URL(referrer).hostname;
  } catch {
    return null;
  }

  const bareReferrerHost = toBareHost(referrerHost);
  if (!bareReferrerHost) {
    return null;
  }

  const bareOwnDomain = toBareHost(ownDomain);
  if (bareOwnDomain && (bareReferrerHost === bareOwnDomain || bareReferrerHost.endsWith("." + bareOwnDomain))) {
    return null;
  }

  return bareReferrerHost;
}
