import clsx from "clsx";
import "./ImageContainer.scss";

export interface ImageContainerProps {
  /** Width of the image (used to calculate aspect ratio) */
  width?: number;
  /** Height of the image (used to calculate aspect ratio) */
  height?: number;
  /** Aspect ratio as a string (e.g., "16 / 9"). Takes precedence over width/height */
  aspectRatio?: string;
  /** Additional CSS class names */
  className?: string;
  /** Child elements to wrap */
  children: React.ReactNode;
  /** Test ID for QA automation */
  "data-testid"?: string;
}

/**
 * ImageContainer utility component
 *
 * A utility component that provides aspect ratio support and proper sizing
 * to prevent layout shifts during image loading. This component reserves space
 * for images by setting the aspect ratio, allowing the parent to control width
 * while the container automatically calculates height.
 *
 * The container uses CSS `aspect-ratio` property to reserve space before images load,
 * preventing Cumulative Layout Shift (CLS). It does not set fixed pixel dimensions,
 * making it compatible with responsive layouts and dynamic width calculations (e.g., Swiper).
 *
 * @example
 * ```tsx
 * // Using aspect ratio string
 * <ImageContainer aspectRatio="16 / 9">
 *   <Image src="image.jpg" alt="Description" />
 * </ImageContainer>
 *
 * // Using width/height to calculate aspect ratio
 * <ImageContainer width={1920} height={1080}>
 *   <Image src="image.jpg" alt="Description" />
 * </ImageContainer>
 * ```
 */
export const ImageContainer = ({ width, height, aspectRatio, className = "", children, "data-testid": dataTestId }: ImageContainerProps) => {
  let calculatedAspectRatio: string | undefined;

  if (aspectRatio) {
    calculatedAspectRatio = aspectRatio;
  } else if (width != null && height != null && width > 0 && height > 0) {
    calculatedAspectRatio = `${width} / ${height}`;
  }

  // If no aspect ratio can be determined, render children without container
  if (!calculatedAspectRatio) {
    return <>{children}</>;
  }

  return (
    <div
      className={clsx("v2-image-container", className)}
      style={{
        aspectRatio: calculatedAspectRatio,
      }}
      data-testid={dataTestId}
    >
      {children}
    </div>
  );
};

ImageContainer.displayName = "ImageContainer";

export default ImageContainer;
