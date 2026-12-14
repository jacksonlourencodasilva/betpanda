/**
 * Converts a value to a finite number or returns undefined when invalid.
 * Accepts strings/numbers; filters out NaN and Infinity.
 */
export const toFiniteNumber = (val: unknown): number | undefined => {
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
};
