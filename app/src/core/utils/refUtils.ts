import { MutableRefObject, Ref, RefCallback } from "react";

/**
 * Merges a forwarded ref with a ref the component needs for itself.
 *
 * A component that both accepts `ref` from its consumer and inspects the DOM node
 * internally cannot pass the forwarded ref straight through — both have to point at the
 * same node.
 *
 * @param forwardedRef - The ref received from the consumer. Callback and object refs are both handled.
 * @param internalRef - The component's own ref, populated before the forwarded ref is notified.
 * @returns A callback ref to place on the DOM element.
 *
 * @example
 * ```tsx
 * const Thumbnail = forwardRef<HTMLImageElement, Props>((props, ref) => {
 *   const internalRef = useRef<HTMLImageElement | null>(null);
 *   return <img ref={mergeRefs(ref, internalRef)} {...props} />;
 * });
 * ```
 */
export const mergeRefs =
  <T>(forwardedRef: Ref<T> | undefined, internalRef: MutableRefObject<T | null>): RefCallback<T> =>
  (node: T | null) => {
    // Populate the internal ref first so a consumer's callback never observes the
    // component mid-initialisation.
    internalRef.current = node;

    if (typeof forwardedRef === "function") {
      forwardedRef(node);
    } else if (forwardedRef) {
      (forwardedRef as MutableRefObject<T | null>).current = node;
    }
  };
