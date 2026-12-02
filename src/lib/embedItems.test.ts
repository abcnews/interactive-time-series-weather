import { describe, expect, it } from 'vitest';
import { BUILDER_DEFAULT_HIDDEN_ITEMS, parseHiddenItems, serialiseHiddenItems } from './embedItems';

describe('parseHiddenItems', () => {
  it('reads | separated names in any case, ignoring unknown ones', () => {
    expect(parseHiddenItems('title| Dates |description|junk')).toEqual(new Set(['TITLE', 'DATES', 'DESCRIPTION']));
  });

  it('hides only the title when missing (legacy iframes)', () => {
    expect(parseHiddenItems(null)).toEqual(new Set(['TITLE']));
    expect(parseHiddenItems(undefined)).toEqual(new Set(['TITLE']));
  });

  it('uses the given fallback when missing', () => {
    expect(parseHiddenItems(null, BUILDER_DEFAULT_HIDDEN_ITEMS)).toEqual(new Set(['DESCRIPTION']));
  });

  it('shows everything except the listed items when present', () => {
    expect(parseHiddenItems('').size).toBe(0);
    expect(parseHiddenItems('DATES', BUILDER_DEFAULT_HIDDEN_ITEMS)).toEqual(new Set(['DATES']));
  });
});

describe('serialiseHiddenItems', () => {
  it('writes items in a fixed order', () => {
    expect(serialiseHiddenItems(new Set(['DATES', 'DESCRIPTION', 'TITLE']))).toBe('TITLE|DESCRIPTION|DATES');
    expect(serialiseHiddenItems(new Set())).toBe('');
  });
});
