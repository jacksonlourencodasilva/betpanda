import React, { forwardRef, useMemo } from "react";
import "./Image.scss";

export interface ImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "loading"> {
  /** Image source URL */
  src?: string;
  /** Alternative text for the image (required for accessibility) */
  alt?: string;
  /** Enable/disable lazy loading (default: true) */
  lazy?: boolean;
  /** Callback when image loads successfully */
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  /** Callback when image fails to load */
  onError?: (event: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  /** Additional CSS class names */
  className?: string;
  /** Object fit CSS property */
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  /** Object position CSS property */
  objectPosition?: "top" | "bottom" | "left" | "right" | "center";
}

/**
 * Base Image atom component
 *
 * A simple, reusable image component that serves as the foundation for more complex image components.
 * Follows atomic design principles - this is a basic building block with no business logic.
 *
 * Features:
 * - Native browser lazy loading support
 * - Standard HTML img element with React enhancements
 *
 * @example
 * ```tsx
 * // Basic usage
 * <Image src="image.jpg" alt="Description" width={300} height={200} />
 *
 * // With lazy loading disabled
 * <Image src="image.jpg" alt="Description" lazy={false} />
 *
 * // With ImageContainer for aspect ratio support
 * <ImageContainer width={300} height={200}>
 *   <Image src="image.jpg" alt="Description" />
 * </ImageContainer>
 * ```
 */
export const Image = forwardRef<HTMLImageElement, ImageProps>(
  ({ src, alt, lazy = true, width, height, className = "", onLoad, onError, style, objectFit, objectPosition, fetchPriority, ...props }, ref) => {
    const imageStyle = useMemo(() => {
      const baseStyle: React.CSSProperties = {};
      if (objectFit) baseStyle.objectFit = objectFit;
      if (objectPosition) baseStyle.objectPosition = objectPosition;
      return baseStyle;
    }, [objectFit, objectPosition]);

    if (src == null) return null;

    // React 18.3 doesn't map the camelCase `fetchPriority` prop onto the DOM and logs an
    // "unknown prop" warning. Emit the lowercase `fetchpriority` HTML attribute instead.
    const fetchPriorityAttr: Record<string, string> = fetchPriority ? { fetchpriority: fetchPriority } : {};

    return (
      <img
        ref={ref}
        // `loading` must be assigned before `src`. React applies props in source order, and WebKit
        // commits to fetching the moment `src` is set — while the element is still detached, before a
        // later `loading` attribute exists — so an off-screen image is fetched immediately no matter
        // how far down the page it sits. Blink defers the decision until the element is inserted, which
        // is why the order is invisible there. Measured: swapping these two lines takes an off-screen
        // tile in Safari from fetched-at-load to not-fetched.
        loading={lazy ? "lazy" : undefined}
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={`v2-image ${className}`.trim()}
        style={{ ...imageStyle, ...style }}
        onLoad={onLoad}
        onError={onError}
        {...fetchPriorityAttr}
        {...props}
      />
    );
  },
);

Image.displayName = "Image";

export default Image;
