import { describe, expect, it } from 'vitest';
import {
  describeChart,
  describeSubject,
  formatDayLabel,
  formatPointValue,
  formatRowLabel,
  getDatetimeAttribute,
  groupRowsByDay,
  selectTableRows
} from './accessibility';
import type { DataPoint } from './types';

const HOUR_MS = 60 * 60 * 1000;
const formatValue = (value: number) => `${value}°`;
const formatTime = (point: DataPoint) => point.dailySummary?.date ?? `t${point.x / HOUR_MS}`;

describe('describeSubject', () => {
  it('joins description and name, skipping blanks', () => {
    expect(describeSubject({ name: 'Sydney', description: 'Temperature' })).toBe('Temperature at Sydney');
    expect(describeSubject({ name: 'Sydney' })).toBe('Sydney');
    expect(describeSubject({})).toBe('');
  });
});

describe('formatPointValue', () => {
  it('prefixes daily summaries with their kind', () => {
    expect(formatPointValue({ x: 0, y: 20 }, formatValue)).toBe('20°');
    expect(formatPointValue({ x: 0, y: 20, dailySummary: { date: '2026-12-01', kind: 'min' } }, formatValue)).toBe(
      'Min 20°'
    );
  });
});

describe('describeChart', () => {
  it('summarises the range, latest, highest and lowest values', () => {
    const data = [
      { x: 0, y: 18 },
      { x: HOUR_MS, y: 25 },
      { x: 2 * HOUR_MS, y: 12 },
      { x: 3 * HOUR_MS, y: 20 }
    ];
    expect(describeChart({ name: 'Sydney', description: 'Temperature', data, formatValue, formatTime })).toBe(
      'Temperature at Sydney, t0 to t3. Latest: 20°, t3. Highest: 25°, t1. Lowest: 12°, t2.'
    );
  });

  it('says data is loading when empty', () => {
    expect(describeChart({ name: '', description: 'Rainfall', data: [], formatValue, formatTime })).toBe(
      'Rainfall. Loading data.'
    );
  });
});

describe('selectTableRows', () => {
  it('keeps the last reading per hour, newest first', () => {
    const data = [
      { x: 0, y: 1 },
      { x: 0.5 * HOUR_MS, y: 2 },
      { x: 1.2 * HOUR_MS, y: 3 },
      { x: 1.9 * HOUR_MS, y: 4 },
      { x: 2 * HOUR_MS, y: 5 }
    ];
    expect(selectTableRows(data).map(({ y }) => y)).toEqual([5, 4, 2]);
  });

  it('keeps both daily summaries even when they share a placeholder time', () => {
    const data: DataPoint[] = [
      { x: 0, y: 10, dailySummary: { date: '2026-12-01', kind: 'min' } },
      { x: 0, y: 25, dailySummary: { date: '2026-12-01', kind: 'max' } }
    ];
    expect(selectTableRows(data).map(({ y }) => y)).toEqual([25, 10]);
  });
});

describe('groupRowsByDay', () => {
  // Midday UTC stays on the same local date in every timezone from UTC-12 to UTC+13
  const midday = (day: number, minutes = 0) => Date.UTC(2026, 11, day, 12, minutes);

  it('groups consecutive rows by day, keeping order', () => {
    const rows = [
      { x: midday(4, 30), y: 3 },
      { x: midday(4), y: 2 },
      { x: midday(3), y: 1 }
    ];
    const groups = groupRowsByDay(rows);
    expect(groups.map(({ dayKey, rows }) => [dayKey, rows.map(({ y }) => y)])).toEqual([
      ['2026-12-04', [3, 2]],
      ['2026-12-03', [1]]
    ]);
    expect(groups[0].dayLabel).toBe(formatDayLabel('2026-12-04'));
  });

  it('groups daily summaries by their own date', () => {
    const rows: DataPoint[] = [
      { x: 0, y: 25, dailySummary: { date: '2026-12-01', kind: 'max' } },
      { x: 0, y: 10, dailySummary: { date: '2026-12-01', kind: 'min' } }
    ];
    expect(groupRowsByDay(rows).map(({ dayKey, rows }) => [dayKey, rows.length])).toEqual([['2026-12-01', 2]]);
  });
});

describe('formatRowLabel', () => {
  it('shows the kind for daily summaries, since their time is a placeholder', () => {
    expect(formatRowLabel({ x: 0, y: 0, dailySummary: { date: '2026-12-01', kind: 'max' } })).toBe('Max');
  });
});

describe('formatDayLabel', () => {
  it('names the weekday and date without shifting the day', () => {
    expect(formatDayLabel('2026-12-03')).toContain('3');
    expect(formatDayLabel('2026-12-03')).toMatch(/Thursday|Thu/);
  });
});

describe('getDatetimeAttribute', () => {
  it('uses the date for daily summaries and ISO time otherwise', () => {
    expect(getDatetimeAttribute({ x: 0, y: 0, dailySummary: { date: '2026-12-01', kind: 'max' } })).toBe('2026-12-01');
    expect(getDatetimeAttribute({ x: 0, y: 0 })).toBe('1970-01-01T00:00:00.000Z');
  });
});
