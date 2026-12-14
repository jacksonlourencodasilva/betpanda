import { useState, useLayoutEffect, RefObject } from "react";

/**
 * Hook to check if an image is cached in the browser.
 *
 * Reads the rendered element's `complete` state in a layout effect, so the
 * answer is available before paint. The ref is required: probing a URL with a
 * detached image element would start a real network request that bypasses
 * `loading="lazy"`, eagerly fetching images that may never enter the viewport.
 *
 * @param src - Image source URL to check
 * @param imageRef - Ref to the rendered image element
 * @returns Boolean indicating if the image is cached
 *
 * @example
 * ```tsx
 * const imageRef = useRef<HTMLImageElement>(null);
 * const isCached = useImageCache(imageSrc, imageRef);
 * ```
 */
export const useImageCache = (src: string | undefined, imageRef: RefObject<HTMLImageElement>): boolean => {
  const [isCached, setIsCached] = useState(false);

  useLayoutEffect(() => {
    if (!src) {
      setIsCached(false);
      return;
    }

    const img = imageRef.current;
    setIsCached(!!img && img.complete && img.naturalWidth !== 0);
  }, [src, imageRef]);

  return isCached;
};
