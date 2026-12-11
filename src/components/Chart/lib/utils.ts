/** Font size of the y-axis tick labels, in px */
export const AXIS_Y_FONT_SIZE = 12;
/** Font size of the x-axis date labels, in px */
export const AXIS_X_FONT_SIZE = 14;

/**
 * Share of the plot height the max label needs above its point: about 20px (12px text, its 4px offset
 * and the line's stroke) of the default chart's 120px plot (150px less 30px of padding).
 */
const MAX_LABEL_SPACE = 20 / 120;

/**
 * The top of a rounded y domain, leaving room for the max label above the highest point.
 *
 * The top is the next multiple of `roundTo` above the data. When the label doesn't fit under that, the top
 * goes up in half steps (5 for a `roundTo` of 10) until it does. A top that ends on a half step is blank
 * headroom: the y-axis draws no tick or line for it (see getLabelHeadroom). Without this, ValueLabel flips
 * the label below the point, or a whole extra 10 has to be shown.
 */
function fitMaxLabel({ rawMax, min, roundTo }: { rawMax: number; min: number; roundTo: number }): number {
  const halfStep = roundTo / 2;
  const roundedRawMax = Math.ceil(rawMax / roundTo) * roundTo;

  // Solves `max - rawMax >= (max - min) * MAX_LABEL_SPACE` for the lowest max
  const maxForLabel = (rawMax - min * MAX_LABEL_SPACE) / (1 - MAX_LABEL_SPACE);

  return Math.max(roundedRawMax, Math.ceil(maxForLabel / halfStep) * halfStep);
}

/**
 * Calculate domain bounds from data values with optional padding and rounding.
 * When rounding, the top is set by the space the max label needs rather than `padding` (see fitMaxLabel).
 * @param values Array of numeric values
 * @param padding Percentage padding to add to min/max (default: 0.1 = 10%)
 * @param roundTo Power of 10 to round to (default: 10)
 * @param minLimit Optional hard minimum limit
 * @param maxLimit Optional hard maximum limit
 * @returns [min, max] domain bounds
 */
export function calculateDomain(
  values: number[],
  padding = 0.1,
  roundTo = 10,
  minLimit?: number,
  maxLimit?: number
): [number, number] {
  if (values.length === 0) {
    const fallbackMin = minLimit ?? 0;
    const fallbackMax = maxLimit ?? 100;
    return [fallbackMin, fallbackMax];
  }

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const range = rawMax - rawMin;
  const paddingAmount = range * padding;

  let min = rawMin - paddingAmount;
  let max = rawMax + paddingAmount;

  // Zero-guard: If raw data is entirely positive, don't let padding/rounding dip below zero
  if (rawMin >= 0 && min < 0) min = 0;
  // Similarly for negative data (optional but consistent)
  if (rawMax <= 0 && max > 0) max = 0;

  // If a constraint is provided, we clamp to it
  if (minLimit !== undefined) min = Math.max(min, minLimit);
  if (maxLimit !== undefined) max = Math.min(max, maxLimit);

  // Apply rounding to the nearest "roundTo" (usually 10)
  // We floor the min and ceil the max to ensure data fits inside
  if (roundTo > 0) {
    min = Math.floor(min / roundTo) * roundTo;
    max = fitMaxLabel({ rawMax, min, roundTo });
  }

  // Re-clamp after rounding if needed (e.g. padding + rounding pushed it past a hard limit)
  if (minLimit !== undefined) min = Math.max(min, minLimit);
  if (maxLimit !== undefined) max = Math.min(max, maxLimit);

  // Ensure we have a valid range (at least one tick interval)
  if (min === max) {
    min -= roundTo || 5;
    max += roundTo || 5;
    if (minLimit !== undefined) min = Math.max(min, minLimit);
    if (maxLimit !== undefined) max = Math.min(max, maxLimit);
  }

  return [min, max];
}

/**
 * The blank space at the top of a y domain made by calculateDomain's label headroom: the distance from
 * `domainMax` down to the nearest multiple of `roundTo`. The y-axis draws no ticks or lines in this space.
 * Returns 0 when `domainMax` is already a round number.
 */
export function getLabelHeadroom(domainMax: number, roundTo = 10): number {
  if (roundTo <= 0) return 0;
  return domainMax - Math.floor(domainMax / roundTo) * roundTo;
}

/**
 * Estimates the width of a string at `fontSize`, from a rule of thumb for sans-serif fonts:
 * 0.9em for wide characters (m, M, W, %), 0.3em for narrow ones (space and punctuation), 0.6em for the rest.
 * This is close enough to work, and significantly faster than trying to copyfit.
 * @param str The string to estimate the width of
 * @param fontSize Font size in px
 * @returns Estimated width in pixels
 */
export function estimateTextWidth(str: string, fontSize: number): number {
  let ems = 0;
  for (const char of str) {
    if (/[mMW%]/.test(char)) ems += 0.9;
    else if (/[.,\-°\s]/.test(char)) ems += 0.3;
    else ems += 0.6;
  }
  return ems * fontSize;
}
