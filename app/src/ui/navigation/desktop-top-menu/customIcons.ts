import customIconsIndex from "../../../assets/custom-icons/custom/index.json";

/**
 * Whether a menu icon class belongs to the bundled custom icon font. Every value of the index is
 * searched, the timestamp string included, so an empty class name counts as available and still
 * renders an empty `<i>` that operator skins may style.
 */
export function isCustomIconAvailable(className?: string): boolean {
  if (className === undefined) {
    return false;
  }
  return Object.values(customIconsIndex).some((value) => value.includes(className));
}
