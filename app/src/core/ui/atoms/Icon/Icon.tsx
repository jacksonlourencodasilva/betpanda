import clsx from "clsx";
import { CSSProperties } from "react";
import "./Icon.scss";
import { SVG_ICONS } from "./svg-icons";
import type { IconName } from "./svg-icons";

export type { IconName };

interface IconProps {
  /** Name of the icon to display from SVG_ICONS */
  name: IconName;
  /** Rendered size in pixels. Omit to inherit the 24px default from CSS. */
  size?: number;
  /** Additional CSS classes to apply */
  className?: string;
  /**
   * Accessible name. Omit it for a decorative icon — most icons sit inside a
   * control that already carries the name, and naming them too announces the
   * same affordance twice. Pass it only when the icon is the sole content of a
   * control that has no name of its own, or when it conveys standalone meaning.
   */
  "aria-label"?: string;
  /** Test ID for QA automation */
  "data-testid"?: string;
}

/**
 * Icon component that renders SVG icons from the closed chrome-icon registry.
 *
 * Colour comes from CSS. `fill="currentColor"` is a presentation attribute on the
 * `<path>`, so `color` on the icon or any ancestor paints it. A `fill` rule has to
 * match the `<path>` too — one matching the `<svg>` only supplies an inherited
 * value, which loses to the path's own attribute.
 *
 * The emitted `icon-${name}` class is a public skinning contract; operator
 * stylesheets target it directly.
 *
 * @example
 * ```tsx
 * // Decorative — the default, and what every call site inside a control uses.
 * <button aria-label={t("ui.actions.copy", undefined, "Copy to clipboard")}>
 *   <Icon name="copy" size={17} />
 * </button>
 *
 * // Standalone — no labelable ancestor exists, so the glyph itself carries the name.
 * // Lint forbids this outside the atom's own tests; move the name to the control instead.
 * <Icon name="close" aria-label={t("common.close", undefined, "Close")} />
 * ```
 */
export const Icon = (props: IconProps): JSX.Element | null => {
  const { name, size, className = "", "aria-label": ariaLabel, "data-testid": dataTestId } = props;
  const icon = SVG_ICONS[name];

  if (!icon) {
    return null;
  }

  return (
    <svg
      className={clsx("core-icon", `icon-${name}`, className)}
      viewBox={icon.viewBox}
      /*
       * Sizing goes through the custom property rather than `font-size` directly:
       * an inline `font-size` outranks any plain stylesheet rule, which would force
       * operator skins to reach for `!important` on every icon they resize.
       */
      style={size === undefined ? undefined : ({ "--core-icon-size": `${size}px` } as CSSProperties)}
      /*
       * An unnamed icon is hidden rather than left as an unlabelled image, so a
       * screen reader never announces a nameless graphic.
       */
      role={ariaLabel ? "img" : undefined}
      focusable="false"
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : "true"}
      data-testid={dataTestId}
    >
      <path
        d={icon.path}
        fill="currentColor"
      />
    </svg>
  );
};

Icon.displayName = "Icon";
