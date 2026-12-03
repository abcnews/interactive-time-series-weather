import { describe, expect, it } from 'vitest';
import { calculateDomain, getLabelHeadroom } from './utils';

describe('calculateDomain', () => {
  it('rounds to the next 10 when the max label fits under it', () => {
    expect(calculateDomain([12, 25])).toEqual([10, 30]);
  });

  it('adds half a step of headroom when the max label would go past the next 10', () => {
    expect(calculateDomain([10, 29])).toEqual([0, 35]);
    expect(calculateDomain([15, 37.5])).toEqual([10, 45]);
  });

  it('goes to the next whole step when half a step is not enough room', () => {
    expect(calculateDomain([10, 30])).toEqual([0, 40]);
  });

  it('never adds headroom past a hard max', () => {
    expect(calculateDomain([50, 98], 0.1, 10, 0, 100)).toEqual([40, 100]);
  });

  it('adds headroom to negative data too', () => {
    expect(calculateDomain([-20, -11])).toEqual([-30, -5]);
  });

  it('adds no headroom without rounding', () => {
    expect(calculateDomain([0, 10], 0.1, 0)).toEqual([0, 11]);
  });
});

describe('getLabelHeadroom', () => {
  it('measures the space above the last round number', () => {
    expect(getLabelHeadroom(35)).toBe(5);
    expect(getLabelHeadroom(-5)).toBe(5);
  });

  it('is 0 for round numbers or no rounding', () => {
    expect(getLabelHeadroom(40)).toBe(0);
    expect(getLabelHeadroom(100)).toBe(0);
    expect(getLabelHeadroom(35, 0)).toBe(0);
  });
});
