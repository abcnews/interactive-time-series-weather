export interface DataPoint {
  x: number;
  y: number;
  /** True when data is missing between the previous point and this one. The line (and area) break here. */
  gapBefore?: boolean;
  /** Daily max/min from historical data. Its x is a placeholder time, so only the date and kind are shown. */
  dailySummary?: { date: string; kind: 'max' | 'min' };
}
