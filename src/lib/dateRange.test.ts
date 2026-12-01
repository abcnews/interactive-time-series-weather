import { describe, expect, it } from 'vitest';
import { getDateRangeFromParams, getRollingDateRange, parseRollingDays } from './dateRange';

const NOW = Date.parse('2026-12-01T03:00:00Z');

describe('getRollingDateRange', () => {
  it('goes back the given number of whole days and ends today', () => {
    expect(getRollingDateRange({ days: 1, now: NOW })).toEqual({ startDate: '2026-11-30', endDate: '2026-12-01' });
    expect(getRollingDateRange({ days: 5, now: NOW })).toEqual({ startDate: '2026-11-26', endDate: '2026-12-01' });
  });

  it('crosses year boundaries', () => {
    expect(getRollingDateRange({ days: 3, now: Date.parse('2027-01-02T00:00:00Z') })).toEqual({
      startDate: '2026-12-30',
      endDate: '2027-01-02'
    });
  });
});

describe('parseRollingDays', () => {
  it('accepts positive whole numbers', () => {
    expect(parseRollingDays('3')).toBe(3);
  });

  it('rejects missing, zero, negative and fractional values', () => {
    expect(parseRollingDays(null)).toBeNull();
    expect(parseRollingDays('')).toBeNull();
    expect(parseRollingDays('0')).toBeNull();
    expect(parseRollingDays('-2')).toBeNull();
    expect(parseRollingDays('1.5')).toBeNull();
    expect(parseRollingDays('abc')).toBeNull();
  });
});

describe('getDateRangeFromParams', () => {
  it('uses a rolling window when `days` is set, ignoring fixed dates', () => {
    const params = new URLSearchParams('days=2&startDate=2026-01-01&endDate=2026-01-05');
    expect(getDateRangeFromParams(params, NOW)).toEqual({ startDate: '2026-11-29', endDate: '2026-12-01' });
  });

  it('falls back to fixed dates', () => {
    const params = new URLSearchParams('startDate=2026-01-01&endDate=2026-01-05');
    expect(getDateRangeFromParams(params, NOW)).toEqual({ startDate: '2026-01-01', endDate: '2026-01-05' });
  });

  it('falls back to fixed dates when `days` is invalid', () => {
    const params = new URLSearchParams('days=0&startDate=2026-01-01&endDate=2026-01-05');
    expect(getDateRangeFromParams(params, NOW)).toEqual({ startDate: '2026-01-01', endDate: '2026-01-05' });
  });
});
