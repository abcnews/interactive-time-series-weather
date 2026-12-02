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

/** `title|Dates|junk` → Set { 'TITLE', 'DATES' }. Unknown names are ignored. */
export const parseHiddenItems = (list?: string | null): Set<EmbedItem> =>
  new Set(
    (list ?? '')
      .toUpperCase()
      .split('|')
      .map(item => item.trim())
      .filter(isEmbedItem)
  );

/** The `hide` param value, in a fixed order so urls don't change when items are toggled in a different order */
export const serialiseHiddenItems = (hidden: Set<EmbedItem>): string => EMBED_ITEMS.filter(item => hidden.has(item)).join('|');
