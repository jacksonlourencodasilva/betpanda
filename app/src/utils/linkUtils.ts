/**
 * Utility function to determine if a URL is an external link
 * @param href - The URL to check
 * @returns true if the link is external (http://, https://, or //), false otherwise
 */
export const isExternalLink = (href: string): boolean => {
  if (!href) {
    return false;
  }
  return href.startsWith("http://") || href.startsWith("https://") || href.startsWith("//") || href.startsWith("www.");
};
