import { forwardRef, useState, useEffect, useRef } from "react";
import { Image, ImageProps } from "../../atoms/Image/Image";
import { FadeIn } from "../../atoms/animations/FadeIn";
import { useImageCache } from "../../../hooks/useImageCache";
import { mergeRefs } from "../../../utils/refUtils";
import clsx from "clsx";
import "./FadeInImage.scss";

export type FadeInImageProps = ImageProps;

/**
 * FadeInImage molecule component
 *
 * A composition of FadeIn and Image atoms that provides an image with fade-in animation.
 * This follows atomic design principles by keeping the Image atom simple and composing
 * behavior at the molecule level.
 *
 * Features:
 * - All Image component features (lazy loading, object fit, etc.)
 * - Fade-in animation starts only after image is fully loaded
 * - Skips animation for cached images (shows immediately)
 *
 * For images without fade-in animation, use the base Image component instead.
 *
 * @example
 * ```tsx
 * // Basic usage
 * <FadeInImage src="image.jpg" alt="Description" width={300} height={200} />
 * ```
 */
export const FadeInImage = forwardRef<HTMLImageElement, FadeInImageProps>(({ onLoad, onError, src, className, ...imageProps }, ref) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const internalRef = useRef<HTMLImageElement | null>(null);
  const isImageCached = useImageCache(src, internalRef);

  useEffect(() => {
    if (isImageCached && !isLoaded) {
      setIsLoaded(true);
    }
  }, [isImageCached, isLoaded]);

  const handleLoad = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    onLoad?.(event);
  };

  const handleError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setHasError(true);
    onError?.(event);
  };

  if (hasError || !src) {
    return null;
  }

  const shouldAnimate = isLoaded && !isImageCached;

  return (
    <FadeIn
      startAnimation={shouldAnimate}
      showImmediate={isImageCached}
    >
      <Image
        ref={mergeRefs(ref, internalRef)}
        src={src}
        onLoad={handleLoad}
        onError={handleError}
        className={clsx(
          "v2-fade-in-image",
          {
            "v2-fade-in-image--loading": !isLoaded,
          },
          className,
        )}
        {...imageProps}
      />
    </FadeIn>
  );
});

FadeInImage.displayName = "FadeInImage";

export default FadeInImage;
