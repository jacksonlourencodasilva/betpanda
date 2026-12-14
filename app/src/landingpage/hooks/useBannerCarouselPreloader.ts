import { useMemo } from "react";
import { Banner } from "../../contenful/types";
import { toGrid } from "../../user/ui/utils";
import { useImagePreloader } from "../../core/hooks/useImagePreloader";
import { isMobile } from "react-device-detect";

/**
 * Extracts image URLs from banners, respecting mobile/desktop variants.
 */
const getImageUrlsFromBanners = (banners: Banner[]): string[] => {
  const urls = banners
    .map((b) => {
      let url = b.image?.fields?.file?.url;
      if (!url) {
        url = b.imageUrl;
      }
      if (isMobile) {
        let mobileUrl = b.mobileImage?.fields?.file?.url;
        if (!mobileUrl) {
          mobileUrl = b.mobileImageUrl;
        }
        if (mobileUrl) {
          return mobileUrl;
        }
      }
      return url;
    })
    .filter((url): url is string => !!url);
  return Array.from(new Set(urls));
};

/**
 * Custom hook for banner carousel image preloading.
 * Handles two-phase preloading:
 * - Phase 1: Preloads first two slides (critical images)
 * - Phase 2: Once Phase 1 completes, preloads remaining images in background
 *
 * @param banners - Array of banners to extract images from
 * @param gridSize - Number of banners per slide
 * @returns Object with shouldEnableAutoSlide boolean
 */
export const useBannerCarouselPreloader = (banners: Banner[] | null | undefined, gridSize: number): { shouldEnableAutoSlide: boolean } => {
  // Phase 1: Extract URLs from first two slides (critical images)
  const firstTwoSlidesImageUrls = useMemo(() => {
    if (!banners || banners.length === 0) {
      return [];
    }

    const slideGrid = toGrid(banners, gridSize);
    const firstSlideBanners = slideGrid[0] || [];
    const secondSlideBanners = slideGrid[1] || [];
    const allBanners = [...firstSlideBanners, ...secondSlideBanners];
    return getImageUrlsFromBanners(allBanners);
  }, [banners, gridSize]);

  // Phase 1: Preload critical images (first two slides)
  const { state: criticalImageLoadingState } = useImagePreloader(firstTwoSlidesImageUrls);

  // Phase 2: Extract URLs from remaining slides (slides 3 onwards)
  // Only compute when Phase 1 is complete to start background loading
  const remainingSlidesImageUrls = useMemo(() => {
    if (!banners || banners.length === 0 || criticalImageLoadingState !== "loaded") {
      return [];
    }

    const slideGrid = toGrid(banners, gridSize);
    // Get all slides starting from index 2 (third slide onwards)
    const remainingBanners = slideGrid.slice(2).flat();
    return getImageUrlsFromBanners(remainingBanners);
  }, [banners, gridSize, criticalImageLoadingState]);

  // Phase 2: Preload remaining images in background (starts when Phase 1 completes)
  useImagePreloader(remainingSlidesImageUrls);

  const shouldEnableAutoSlide = useMemo(() => {
    const hasBanners = Boolean(banners && banners.length > 0);
    return hasBanners && criticalImageLoadingState === "loaded";
  }, [banners, criticalImageLoadingState]);

  return { shouldEnableAutoSlide };
};
