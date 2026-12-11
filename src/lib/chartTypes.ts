import { BASE_URL } from './util';
import type { MetricType, MetricProps, ObservationType } from '../types';

export type { MetricType, MetricProps, ObservationType };

const METRAWEATHER_ATTR = "Times shown in user's local time. Source: MetraWeather.";

/** Rain readings: one decimal place under 10 mm, whole millimetres from 10 mm up */
const formatRain = (v: number) => {
  const oneDecimal = Math.round(v * 10) / 10;
  return oneDecimal < 10 ? `${oneDecimal.toFixed(1)} mm` : `${Math.round(v)} mm`;
};

/** Rain axis ticks: whole millimetres */
const formatRainAxis = (v: number) => `${Math.round(v)} mm`;

export const metricProperties: Record<MetricType, MetricProps> = {
  gust: {
    name: 'Wind kilometre per hour (peak gust)',
    heading: {
      heading: 'Wind gusts',
      capitalCitiesHeading: 'Capital city wind gusts',
      subheading: 'Kilometres per hour'
    },
    editorialNotes: `The wind gust (mean over last 10 min) in km/h. Data is fetched by Data Services every ~30 mins, so we're missing ⅔ the data points required to make an accurate chart. We may miss official max or min values on our chart which may or may not be critical.`,
    // knot to km - https://en.wikipedia.org/wiki/Knot_(unit)
    parseValue: (value: number) => value * 1.852,
    formatValue: (v: number) => `${v.toFixed(0)} km/h`,
    formatAxisValue: (v: number) => `${Math.round(v)}`,
    dataUrl: BASE_URL + '/assets/stations/windGustSpdKnots',
    attribution: METRAWEATHER_ATTR,
    colour: '#00297E',
    darkColour: '#AFD6FD',
    yMin: 0
  },
  humidity: {
    name: 'Relative humidity',
    heading: {
      heading: 'Relative humidity',
      capitalCitiesHeading: 'Capital city relative humidity'
    },
    editorialNotes: '',
    formatValue: (v: number) => `${v.toFixed(0)}%`,
    dataUrl: BASE_URL + '/assets/stations/relativeHumidityPct',
    attribution: METRAWEATHER_ATTR,
    colour: '#664CB3',
    darkColour: '#AB96EB',
    yMin: 0,
    yMax: 100
  },
  rainSince9am: {
    name: 'Rainfall (since 9am)',
    heading: {
      heading: 'Rainfall since 9am',
      capitalCitiesHeading: 'Capital city rainfall since 9am'
    },
    editorialNotes: `Rainfall accumulates each day and resets at 9am local time.`,
    dataUrl: BASE_URL + '/assets/stations/precipitationSince9amMM',
    formatValue: formatRain,
    formatAxisValue: formatRainAxis,
    attribution: METRAWEATHER_ATTR,
    colour: '#007BC7',
    darkColour: '#0092ED',
    yMin: 0
  },
  rainCumulative: {
    name: 'Rainfall',
    heading: {
      heading: 'Rainfall',
      capitalCitiesHeading: 'Capital city rainfall'
    },
    editorialNotes: 'Rainfall accumulates over the duration of the chart.',
    dataUrl: BASE_URL + '/assets/stations/rainfallSpot',
    aggregate: 'cumulative',
    historical: {
      url: 'https://abcnewsdata.sgp1.digitaloceanspaces.com/data-bom-weather-historical/rainfall',
      field: 'rainMm'
    },
    formatValue: formatRain,
    formatAxisValue: formatRainAxis,
    attribution: METRAWEATHER_ATTR,
    colour: '#007BC7',
    darkColour: '#0092ED',
    yMin: 0
  },
  tempc: {
    name: 'Temperature (degrees celsius)',
    heading: {
      heading: 'Temperatures',
      capitalCitiesHeading: 'Capital city temperatures',
      subheading: 'Degrees celsius'
    },
    editorialNotes: ``,
    dataUrl: BASE_URL + '/assets/stations/tempC',
    historical: {
      url: 'https://abcnewsdata.sgp1.digitaloceanspaces.com/data-bom-weather-historical/tempc',
      field: 'tempC',
      maxMinPair: true
    },
    formatValue: (v: number) => `${v.toFixed(1)}°C`,
    formatAxisValue: (v: number) => `${Math.round(v)}C`,
    attribution: METRAWEATHER_ATTR,
    colour: '#A61268',
    darkColour: '#BA4A9F'
  }
};
