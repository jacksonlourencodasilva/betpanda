import { ImgixParams } from "../types/image";

const IMGIX_HOSTNAMES = ["imgix.net", "imgix.com"];

/**
 * Builds an IMGIX URL with optimization parameters
 *
 * @param baseUrl - Base image URL or path
 * @param params - IMGIX optimization parameters
 * @returns Complete IMGIX URL with parameters
 *
 * @example
 * ```ts
 * buildImgixUrl('image.jpg', { format: 'webp', quality: 80, width: 300 })
 * // Returns: 'image.jpg?format=webp&q=80&w=300'
 * ```
 */
export function buildImgixUrl(baseUrl: string, params?: ImgixParams): string {
  if (!params || Object.keys(params).length === 0) {
    return baseUrl;
  }

  // Handle relative URLs by creating a temporary absolute URL
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    url = new URL(baseUrl, window.location.origin);
  }
  const searchParams = url.searchParams;

  // Map common parameters to IMGIX format
  if (params.format) {
    searchParams.set("fm", params.format);
  }
  if (params.quality !== undefined) {
    searchParams.set("q", params.quality.toString());
  }
  if (params.width !== undefined) {
    searchParams.set("w", params.width.toString());
  }
  if (params.height !== undefined) {
    searchParams.set("h", params.height.toString());
  }
  if (params.fit) {
    searchParams.set("fit", params.fit);
  }
  if (params.crop) {
    searchParams.set("crop", params.crop);
  }
  if (params.auto) {
    searchParams.set("auto", params.auto);
  }
  if (params.blur !== undefined) {
    searchParams.set("blur", params.blur.toString());
  }
  if (params.sharpen !== undefined) {
    searchParams.set("sharpen", params.sharpen.toString());
  }

  // If original baseUrl was relative, return just the pathname + search
  if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://") && !baseUrl.startsWith("//")) {
    return `${url.pathname}${url.search}`;
  }

  return url.toString();
}

/**
 * Detects if a URL is likely an IMGIX URL.
 *
 * @param url - URL to check
 * @returns True if URL appears to be from IMGIX
 */
export function isImgixUrl(url: string): boolean {
  try {
    const urlObj = new URL(url, window.location.origin);
    // Check if hostname matches or ends with any IMGIX hostname (handles subdomains like nano.imgix.net)
    return IMGIX_HOSTNAMES.some((hostname) => urlObj.hostname === hostname || urlObj.hostname.endsWith(`.${hostname}`));
  } catch {
    return false;
  }
}
