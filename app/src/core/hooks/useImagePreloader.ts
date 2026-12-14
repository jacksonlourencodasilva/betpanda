import { useEffect, useState } from "react";

export type ImagePreloaderState = "idle" | "loading" | "loaded";

/**
 * Preloads images and tracks loading state.
 * Returns the current state of image loading.
 *
 * States:
 * - "idle": No URLs provided or empty array - nothing to load
 * - "loading": URLs provided, actively loading images
 * - "loaded": All images have loaded (or failed to load, counted as loaded to prevent blocking)
 *
 * example usage:
 * const { state } = useImagePreloader(imageUrls);
 * if (state === "loaded") {
 *   return <div>Images loaded</div>;
 * }
 * if (state === "loading") {
 *   return <div>Images loading...</div>;
 * }
 * return <div>No images to load</div>;
 *
 * @param imageUrls - Array of image URLs to preload
 * @returns Object with loading state
 */
export const useImagePreloader = (imageUrls: string[]): { state: ImagePreloaderState } => {
  const [state, setState] = useState<ImagePreloaderState>("idle");

  useEffect(() => {
    setState("idle");

    // If no URLs to load, stay in idle state
    if (imageUrls.length === 0) {
      return;
    }

    setState("loading");

    let loadedCount = 0;
    const images: HTMLImageElement[] = [];

    const handleImageLoaded = () => {
      loadedCount++;
      if (loadedCount === imageUrls.length) {
        setState("loaded");
      }
    };

    imageUrls.forEach((url) => {
      if (!url) {
        // Count empty URLs as already loaded
        handleImageLoaded();
        return;
      }

      const img = new Image();
      let isHandled = false;

      const handleLoad = () => {
        if (!isHandled) {
          isHandled = true;
          handleImageLoaded();
        }
      };

      img.onload = handleLoad;
      img.onerror = handleLoad; // Count errors as loaded to prevent blocking
      img.src = url;
      images.push(img);

      // Check if image was already cached (check after setting src)
      // For cached images, complete might be true immediately
      if (img.complete && img.naturalWidth > 0) {
        handleLoad();
      }
    });

    return () => {
      images.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
    };
  }, [imageUrls]);

  return { state };
};
