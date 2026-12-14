import { RefCallback, useCallback, useEffect, useRef, useState } from "react";

/** Scroll distance past which both site headers switch to their `scrolled` style. */
export const HEADER_SCROLLED_THRESHOLD_PX = 70;

/**
 * Whether the window is scrolled more than `threshold` pixels, for the element the returned ref is
 * attached to. Starts false and follows scroll events only while the element is mounted. Scroll
 * events fired while a route hides the element are missed, so when the element mounts again after
 * being removed the value is taken from the current scroll position at once.
 */
export function useScrolledPast<T extends HTMLElement>(threshold: number): [boolean, RefCallback<T>] {
  const [scrolled, setScrolled] = useState(false);
  const elementRef = useRef<T | null>(null);
  const wasRemovedRef = useRef(false);

  const ref = useCallback<RefCallback<T>>(
    (element) => {
      elementRef.current = element;
      if (!element) {
        wasRemovedRef.current = true;
      } else if (wasRemovedRef.current) {
        wasRemovedRef.current = false;
        setScrolled(window.scrollY > threshold);
      }
    },
    [threshold],
  );

  useEffect(() => {
    function handleScroll(): void {
      if (elementRef.current) {
        setScrolled(window.scrollY > threshold);
      }
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [threshold]);

  return [scrolled, ref];
}
