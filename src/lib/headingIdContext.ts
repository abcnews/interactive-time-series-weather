import { getContext, setContext } from 'svelte';

/**
 * Shares the id of the heading above the charts (from `Sparklines`) so `ChartHeading` can put it on the
 * heading and `SparklineViz` can name its list of charts after it, without passing it through each metric's
 * wrapper component.
 */
const HEADING_ID_KEY = Symbol('headingId');

export const setHeadingIdContext = (headingId: string) => setContext(HEADING_ID_KEY, headingId);

/** Undefined when no parent set the context, so nothing is labelled */
export const getHeadingIdContext = (): string | undefined => getContext<string | undefined>(HEADING_ID_KEY);
