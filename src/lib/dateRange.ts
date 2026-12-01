const DAY_MS = 24 * 60 * 60 * 1000;

export type DateRange = { startDate: string; endDate: string };

/** YYYY-MM-DD (UTC), matching how the daily data files are named */
const toIsoDate = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);

/**
 * A rolling window of `days` whole days back from today, plus today so far.
 * Worked out when the chart loads, so an embed always shows the latest data.
 */
export function getRollingDateRange({ days = 5, now = Date.now() }: { days?: number; now?: number } = {}): DateRange {
  return { startDate: toIsoDate(now - days * DAY_MS), endDate: toIsoDate(now) };
}

/** The `days` url param as a whole number of days, or null if absent or not a positive integer */
export function parseRollingDays(value: string | null) {
  const days = Number(value);
  if (!value || !Number.isInteger(days) || days < 1) {
    return null;
  }
  return days;
}

/**
 * The date range from url params. A `days` param (rolling window) wins over fixed
 * `startDate`/`endDate`, so old embeds with fixed dates keep working unchanged.
 */
export function getDateRangeFromParams(params: URLSearchParams, now = Date.now()): DateRange {
  const rollingDays = parseRollingDays(params.get('days'));
  if (rollingDays) {
    return getRollingDateRange({ days: rollingDays, now });
  }
  return { startDate: params.get('startDate') || '', endDate: params.get('endDate') || '' };
}
