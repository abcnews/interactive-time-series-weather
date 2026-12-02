import type { MetricHeading } from '../../types';

/**
 * BOM IDs of the capital city stations: the builder's default locations.
 * `066022` is also here because it's the Sydney station in the embed's own fallback (`index.ts`).
 */
export const CAPITAL_CITY_BOM_IDS = [
  '040913', // Brisbane
  '066214', // Sydney - Observatory Hill
  '086282', // Melbourne Airport
  '023034', // Adelaide Airport
  '009021', // Perth Airport
  '014015', // Darwin Airport
  '070351', // Canberra Airport
  '094029' // Hobart (Ellerslie Road)
];
const CAPITAL_CITY_STATIONS = new Set([...CAPITAL_CITY_BOM_IDS, '066022']);

/**
 * True when every location is a capital city station. Renamed locations (`040913|Brisbane`) still count,
 * since the name override doesn't change the station.
 */
export const isAllCapitalCities = (locations: string[]): boolean =>
  locations.length > 0 && locations.every(location => CAPITAL_CITY_STATIONS.has(location.split('|')[0]));

/**
 * The heading text for a set of locations, e.g. "Capital city temperatures" when only capitals are shown,
 * otherwise the general "Temperatures".
 */
export const getHeadingText = ({ heading, locations }: { heading: MetricHeading; locations: string[] }) => ({
  heading: isAllCapitalCities(locations) ? heading.capitalCitiesHeading : heading.heading,
  subheading: heading.subheading
});
