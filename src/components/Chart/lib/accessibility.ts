/**
 * @file Text versions of a chart for screen readers. The SVG itself is hidden from them, so these are the
 * only way they get the data.
 */

import type { DataPoint } from './types';

const HOUR_MS = 60 * 60 * 1000;

interface Formatters {
  formatValue: (value: number) => string;
  formatTime: (point: DataPoint) => string;
}

/**
 * A point's value as shown to readers. Daily summary points say whether they are the max or min,
 * because their time is a placeholder and can't tell them apart.
 */
export function formatPointValue(point: DataPoint, formatValue: Formatters['formatValue']): string {
  const value = formatValue(point.y);
  if (!point.dailySummary) return value;
  return `${point.dailySummary.kind === 'max' ? 'Max' : 'Min'} ${value}`;
}

/** What the chart shows, e.g. "Temperature (degrees celsius) at Sydney". Either part can be blank. */
export function describeSubject({ name = '', description = '' }: { name?: string; description?: string }): string {
  return [description, name].filter(Boolean).join(' at ');
}

/**
 * One-paragraph summary for the chart's figure label: what it shows, the time range, and the latest,
 * highest and lowest values. This is what a sighted reader takes from the chart at a glance.
 */
export function describeChart({
  name,
  description,
  data,
  formatValue,
  formatTime
}: { name?: string; description?: string; data: DataPoint[] } & Formatters): string {
  const subject = describeSubject({ name, description }) || 'Chart';
  const [firstPoint] = data;
  const latestPoint = data.at(-1);
  if (!firstPoint || !latestPoint) return `${subject}. Loading data.`;

  const highestPoint = data.reduce((highest, point) => (point.y > highest.y ? point : highest));
  const lowestPoint = data.reduce((lowest, point) => (point.y < lowest.y ? point : lowest));
  const describePoint = (label: string, point: DataPoint) =>
    `${label}: ${formatPointValue(point, formatValue)}, ${formatTime(point)}.`;

  return [
    `${subject}, ${formatTime(firstPoint)} to ${formatTime(latestPoint)}.`,
    describePoint('Latest', latestPoint),
    describePoint('Highest', highestPoint),
    describePoint('Lowest', lowestPoint)
  ].join(' ');
}

/**
 * Rows for the screen reader table: the last reading in each hour, newest first.
 *
 * Observations can arrive every few minutes, which makes a table too long to listen through. The highs
 * and lows that thinning may drop are already in the figure label (see describeChart).
 * Daily summary points are all kept: there are only two a day, and their times are placeholders.
 */
export function selectTableRows(data: DataPoint[]): DataPoint[] {
  const lastPointByBucket = data.reduce((buckets, point) => {
    const bucketKey = point.dailySummary
      ? `${point.dailySummary.date}-${point.dailySummary.kind}`
      : String(Math.floor(point.x / HOUR_MS));
    // Delete first so a later point moves the bucket to the end, keeping time order
    buckets.delete(bucketKey);
    return buckets.set(bucketKey, point);
  }, new Map<string, DataPoint>());

  return [...lastPointByBucket.values()].toReversed();
}

/** A day of table rows, headed by its date */
export interface DayGroup {
  /** Local date as YYYY-MM-DD, for the `<time datetime>` attribute and as a key */
  dayKey: string;
  /** e.g. "Wednesday 3 December" */
  dayLabel: string;
  rows: DataPoint[];
}

/** The viewer's local date as YYYY-MM-DD. Daily summaries use their own date, since their time is a placeholder. */
export function getDayKey(point: DataPoint): string {
  if (point.dailySummary) return point.dailySummary.date;
  const date = new Date(point.x);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Day header text. Parsed as UTC and shown in UTC so the viewer's timezone can't shift the day. */
export function formatDayLabel(dayKey: string): string {
  return new Date(`${dayKey}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC'
  });
}

/**
 * Text for a row's header cell, under its day. Observations show just the time. Daily summaries have no
 * real time, so they show "Max" or "Min" instead.
 */
export function formatRowLabel(point: DataPoint): string {
  if (point.dailySummary) return point.dailySummary.kind === 'max' ? 'Max' : 'Min';
  return new Date(point.x).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/**
 * Splits rows into days, keeping their order, so the table can give each day one header row instead of
 * repeating the date in every row.
 */
export function groupRowsByDay(rows: DataPoint[]): DayGroup[] {
  return rows.reduce<DayGroup[]>((groups, point) => {
    const dayKey = getDayKey(point);
    const currentGroup = groups.at(-1);
    if (currentGroup?.dayKey === dayKey) {
      currentGroup.rows.push(point);
      return groups;
    }
    return [...groups, { dayKey, dayLabel: formatDayLabel(dayKey), rows: [point] }];
  }, []);
}

/** Machine-readable time for a `<time>` element. Daily summaries are dates, not times. */
export function getDatetimeAttribute(point: DataPoint): string {
  return point.dailySummary?.date ?? new Date(point.x).toISOString();
}
