/**
 * @file Parses custom chart colours from url params.
 *
 * Each metric has its own light and dark mode params (`tempcColour=ff0000&tempcDarkColour=ff8080`) so a chart
 * showing several metrics can colour each one separately. The line uses the colour as-is and the area fill uses
 * it at 20%. Either mode can be left out to keep that mode's default metric colour.
 *
 * Hex colours are stored without the leading `#` because `#` starts the hash fragment and
 * would otherwise need escaping in the builder url.
 */

const HEX_PATTERN = /^[0-9a-f]{3}$|^[0-9a-f]{4}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i;

export type ColourMode = 'light' | 'dark';

/** A metric's custom colour for each mode. A missing mode uses the metric's default colour */
export type CustomColour = Partial<Record<ColourMode, string>>;

/** Custom colours keyed by metric (e.g. `{ tempc: { light: '#ff0000' } }`) */
export type MetricColours = Record<string, CustomColour>;

const COLOUR_MODES: ColourMode[] = ['light', 'dark'];

/**
 * Turns a url param value into a CSS colour, or undefined when it's missing or invalid.
 * Accepts hex with or without `#`, plus any other CSS colour the browser supports (e.g. `red`, `rgb(…)`).
 */
export function parseColourParam(value: string | null | undefined): string | undefined {
  const trimmedValue = value?.trim();
  if (!trimmedValue) return;

  const hex = trimmedValue.replace(/^#/, '');
  if (HEX_PATTERN.test(hex)) return `#${hex.toLowerCase()}`;

  // Only browsers can validate named and functional colours
  return globalThis.CSS?.supports?.('color', trimmedValue) ? trimmedValue : undefined;
}

/** Stores a colour in the url, dropping the `#` from hex colours */
export const serialiseColourParam = (colour: string) => colour.replace(/^#/, '');

/** The url param holding a metric's custom colour, e.g. `tempcColour` (light) or `tempcDarkColour` */
export const metricColourParamName = ({ metric, mode }: { metric: string; mode: ColourMode }) =>
  mode === 'dark' ? `${metric}DarkColour` : `${metric}Colour`;

/** True when a custom colour is set for either mode */
export const hasCustomColour = (customColour: CustomColour = {}) => COLOUR_MODES.some(mode => customColour[mode]);

/** Reads one metric's custom colours from url params, leaving out missing or invalid modes */
const parseCustomColour = ({ params, metric }: { params: URLSearchParams; metric: string }): CustomColour =>
  Object.fromEntries(
    COLOUR_MODES.map(mode => [mode, parseColourParam(params.get(metricColourParamName({ metric, mode })))]).filter(
      ([, colour]) => colour
    )
  );

/** Reads the custom colours for each of `metrics` from url params, leaving out metrics without any */
export const parseMetricColours = ({ params, metrics }: { params: URLSearchParams; metrics: string[] }) =>
  Object.fromEntries(
    metrics
      .map(metric => [metric, parseCustomColour({ params, metric })] as const)
      .filter(([, customColour]) => hasCustomColour(customColour))
  ) as MetricColours;

/** Writes the custom colours for each of `metrics` into url params, skipping unset modes */
export function appendMetricColours({
  params,
  metricColours,
  metrics
}: {
  params: URLSearchParams;
  metricColours: MetricColours;
  metrics: string[];
}) {
  metrics
    .flatMap(metric => COLOUR_MODES.map(mode => ({ metric, mode, colour: metricColours[metric]?.[mode] })))
    .filter(({ colour }) => colour)
    .forEach(({ metric, mode, colour }) =>
      params.append(metricColourParamName({ metric, mode }), serialiseColourParam(colour!))
    );
}
