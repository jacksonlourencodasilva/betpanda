import React, { forwardRef, useState, useMemo, useRef } from "react";
import { Image, ImageProps } from "../../atoms/Image/Image";
import { buildImgixUrl } from "../../../utils/imgixUtils";
import { ImgixParams } from "../../../types/image";
import { useImageCache } from "../../../hooks/useImageCache";
import { mergeRefs } from "../../../utils/refUtils";
import "./ImgixImage.scss";
import clsx from "clsx";

// Use small dimensions, low quality, and high blur for fast loading
const IMGIX_PLACEHOLDER_PARAMS: ImgixParams = {
  width: 40,
  height: 40,
  blur: 50,
  quality: 20,
};

export interface ImgixImageProps extends ImageProps {
  /** IMGIX optimization parameters */
  imgixParams?: ImgixParams;
}

/**
 * ImgixImage molecule component
 *
 * Extends the base Image atom with IMGIX-specific functionality including:
 * - IMGIX URL transformation and optimization
 * - IMGIX parameter optimization (format, quality, dimensions, etc.)
 * - Automatic blur placeholder for enhanced loading experience
 *
 * **Important:** This component is designed exclusively for IMGIX URLs.
 * Parent components should check if a URL is an IMGIX URL before using this component.
 * For non-IMGIX URLs, use the base Image component instead.
 *
 * **Blur Placeholder:**
 * - Automatically shown for IMGIX images (only when image is not cached)
 * - Uses a low-quality, highly blurred version, so it arrives well ahead of the full image
 * - Inherits the `lazy` prop rather than always loading eagerly
 * - Automatically fades out when the main image loads
 * - Provides smooth loading experience without layout shifts
 * - Skips placeholder for cached images to avoid unnecessary rendering
 *
 * **Aspect Ratio:**
 * - This component does not handle aspect ratio automatically
 * - Use ImageContainer in parent components when aspect ratio support is needed
 *
 * @param {ImgixImageProps} props - Component props extending ImageProps
 * @param {string} props.src - IMGIX image source URL
 * @param {string} props.alt - Alt text for accessibility
 * @param {ImgixParams} [props.imgixParams] - IMGIX optimization parameters
 * @param {number|string} [props.width] - Image width
 * @param {number|string} [props.height] - Image height
 * @param {string} [props.className] - Additional CSS classes
 * @param {boolean} [props.lazy=true] - Enable native lazy loading (default: true)
 * @param {Function} [props.onLoad] - Callback when image loads
 * @param {Function} [props.onError] - Callback when image fails to load
 * @param {React.CSSProperties} [props.style] - Inline styles
 * @param {React.Ref<HTMLImageElement>} ref - Forwarded ref to the underlying img element
 *
 * @example
 * ```tsx
 * // Basic IMGIX usage with automatic blur placeholder
 * <ImgixImage
 *   src="https://nano.imgix.net/image.jpg"
 *   alt="Game thumbnail"
 *   imgixParams={{ format: 'webp', quality: 80 }}
 * />
 *
 * // Parent component should check URL type first
 * import { isImgixUrl } from '../../../utils/imgixUtils';
 * {isImgixUrl(imageUrl) ? (
 *   <ImgixImage src={imageUrl} alt="Description" />
 * ) : (
 *   <Image src={imageUrl} alt="Description" />
 * )}
 * ```
 */
export const ImgixImage = forwardRef<HTMLImageElement, ImgixImageProps>(
  ({ src, imgixParams, width, height, className = "", onLoad, onError, ...imageProps }, ref) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);

    const blurPlaceholderSrc = useMemo(() => {
      if (!src) {
        return undefined;
      }
      return buildImgixUrl(src, IMGIX_PLACEHOLDER_PARAMS);
    }, [src]);

    const imageSrc = useMemo(() => {
      if (!src) {
        return undefined;
      }
      return buildImgixUrl(src, imgixParams);
    }, [src, imgixParams]);

    const internalRef = useRef<HTMLImageElement | null>(null);
    const isCached = useImageCache(imageSrc, internalRef);
    const shouldShowBlurPlaceholder = blurPlaceholderSrc && !hasError && !isCached;

    if (!src) {
      return null;
    }

    const handleLoad = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
      setIsLoaded(true);
      onLoad?.(event);
    };

    const handleError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
      setHasError(true);
      onError?.(event);
    };

    const imageClasses = clsx(
      {
        "v2-image--loaded": isLoaded,
        "v2-image--error": hasError,
        "v2-image--blur-placeholder": shouldShowBlurPlaceholder && !isLoaded,
      },
      className,
    );

    return (
      <>
        {/* Shares the main image's laziness: an eager placeholder for an off-screen
            thumbnail costs a request the viewer may never need. */}
        {/* Fades out when main image loads via CSS */}
        {shouldShowBlurPlaceholder && blurPlaceholderSrc && (
          <Image
            src={blurPlaceholderSrc}
            alt="Blur placeholder"
            className={clsx("v2-image-blur-placeholder", {
              "v2-image-blur-placeholder--hidden": isLoaded,
            })}
            aria-hidden="true"
            width={width}
            height={height}
            lazy={imageProps.lazy}
          />
        )}

        <Image
          ref={mergeRefs(ref, internalRef)}
          src={imageSrc}
          width={width}
          height={height}
          className={imageClasses + " v2-image-imgix"}
          onLoad={handleLoad}
          onError={handleError}
          {...imageProps}
        />
      </>
    );
  },
);

ImgixImage.displayName = "ImgixImage";

export default ImgixImage;
