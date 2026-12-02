import { describe, expect, it } from 'vitest';
import { parseHiddenItems, serialiseHiddenItems } from './embedItems';

describe('parseHiddenItems', () => {
  it('reads | separated names in any case, ignoring unknown ones', () => {
    expect(parseHiddenItems('title| Dates |description|junk')).toEqual(new Set(['TITLE', 'DATES', 'DESCRIPTION']));
  });

  it('hides nothing when missing or empty', () => {
    expect(parseHiddenItems(null).size).toBe(0);
    expect(parseHiddenItems('').size).toBe(0);
  });
});

describe('serialiseHiddenItems', () => {
  it('writes items in a fixed order', () => {
    expect(serialiseHiddenItems(new Set(['DATES', 'DESCRIPTION', 'TITLE']))).toBe('TITLE|DESCRIPTION|DATES');
    expect(serialiseHiddenItems(new Set())).toBe('');
  });
});
