/**
 * Items the embed can hide with the `hide` url param, `|` separated (e.g. `hide=TITLE|DATES`).
 * Names match interactive-isobands where it has the same item, so editors use the same words in both.
 * - `TITLE`: the heading and subheading above the charts
 * - `DESCRIPTION`: the measurement type and units on each chart, e.g. "Temperature (degrees celsius)"
 * - `DATES`: the "Last updated" line on each chart
 */
export const EMBED_ITEMS = ['TITLE', 'DESCRIPTION', 'DATES'] as const;
export type EmbedItem = (typeof EMBED_ITEMS)[number];

const isEmbedItem = (item: string): item is EmbedItem => (EMBED_ITEMS as readonly string[]).includes(item);

/**
 * Hidden when the url has no `hide` param. Iframes made before the heading existed have no `hide` param,
 * so they keep looking the same (no heading) after the update.
 */
export const LEGACY_HIDDEN_ITEMS: ReadonlySet<EmbedItem> = new Set(['TITLE']);

/** What the builder hides for a new embed: the heading and dates show, the per-chart description doesn't */
export const BUILDER_DEFAULT_HIDDEN_ITEMS: ReadonlySet<EmbedItem> = new Set(['DESCRIPTION']);

/**
 * `title|Dates|junk` → Set { 'TITLE', 'DATES' }. Unknown names are ignored.
 * When a `hide` param exists everything shows except the items listed, so an empty `hide=` shows everything.
 * A missing param (null/undefined) is a legacy iframe and gives `fallback`.
 */
export const parseHiddenItems = (
  list?: string | null,
  fallback: ReadonlySet<EmbedItem> = LEGACY_HIDDEN_ITEMS
): Set<EmbedItem> => {
  if (list == null) return new Set(fallback);
  return new Set(
    list
      .toUpperCase()
      .split('|')
      .map(item => item.trim())
      .filter(isEmbedItem)
  );
};

/** The `hide` param value, in a fixed order so urls don't change when items are toggled in a different order */
export const serialiseHiddenItems = (hidden: Set<EmbedItem>): string => EMBED_ITEMS.filter(item => hidden.has(item)).join('|');
