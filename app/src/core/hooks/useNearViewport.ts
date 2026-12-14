import { RefObject, useEffect, useState } from "react";

export interface NearViewportOptions {
  /** Report near from the first render, without waiting for an observer callback. */
  eager?: boolean;
  rootMargin?: string;
  root?: Element | null;
}

/**
 * One-way "has this element ever been near the viewport" flag.
 *
 * Sticky by construction: once true it never reverts, so consumers can only ever add
 * mounted content — scrolling away can never take it back. Without IntersectionObserver
 * support the hook reports near immediately (fail-open): degrading to mounting
 * everything up front is safe, never mounting at all is not.
 */
export const useNearViewport = (ref: RefObject<Element>, { eager = false, rootMargin, root }: NearViewportOptions = {}): boolean => {
  const [near, setNear] = useState(() => eager || typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (eager || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          // One-shot answer: it can never go back to false, so keeping the
          // observer alive after the first hit is pure overhead.
          observer.disconnect();
          setNear(true);
        }
      },
      { root, rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [eager, ref, root, rootMargin]);

  return near;
};
