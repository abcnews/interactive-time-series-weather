<script lang="ts">
  import ABCAttribution from '../ABCAttribution/ABCAttribution.svelte';
  import Chart from '../Chart/Chart.svelte';
  import { intersectionObserver } from './useIntersectionObserver.js';
  import { emitResize } from '../../lib/util';
  import { calculateDomain, getLabelHeadroom } from '../Chart/lib/utils';
  import { untrack, type Snippet } from 'svelte';
  import { extentStores, rawData } from '../Chart/lib/stores';
  import { DEFAULT_DATA_STATUS, getDataStatusReporter } from './dataStatus.svelte';
  import type { MetricType } from '../../lib/chartTypes';
  import type { DataStatus } from '../../types';
  import { getHiddenItemsContext } from '../../lib/hiddenItemsContext';
  import { getHeadingIdContext } from '../../lib/headingIdContext';

  /**
   * Props for the SparklineViz component.
   */
  interface SparklineVizProps {
    /**
     * Array of placeholder names to display charts for.
     */
    placeholders: string[];

    /**
     * Function to load chart data asynchronously.
     * @returns A promise that resolves to an object containing charts array and optional overrides.
     */
    loadData: () => Promise<{
      charts: Array<{
        /** The name of the chart (e.g., location name) */
        name: string;
        /** Array of data points for the chart */
        chartData: Array<{ x: number; y: number }>;
      }>;
      /** Optional override for y-axis domain */
      yDomain?: [number, number];
      /** Optional override for x-axis domain */
      xDomain?: [number, number];
      /** Optional override for value formatting function */
      formatValue?: (value: number) => string;
      /** Optional override for solid colour */
      colour?: string;
      /** Optional override for dark mode solid colour */
      darkColour?: string;
      /** Which sources the data came from. Without it, live data is assumed and `attribution` is shown. */
      status?: DataStatus;
    }>;

    /**
     * Function to format values for display in labels, tooltips and the readings table.
     */
    formatValue: (value: number) => string;

    /**
     * Function to format y-axis tick labels. Defaults to `formatValue`.
     */
    formatAxisValue?: (value: number) => string;

    /**
     * The domain (min/max) for the y-axis.
     */
    yDomain?: [number, number];

    /**
     * The domain (min/max) for the x-axis.
     */
    xDomain?: [number, number];

    /**
     * Scale function for mapping values to colors.
     */

    /**
     * Solid colour for the chart.
     */
    colour?: string;

    /**
     * Solid colour for the chart in dark mode.
     */
    darkColour?: string;

    /**
     * Free text attribution to display below the charts.
     */
    attribution?: string;
    /**
     * Extra attribution (e.g. links) appended to the same line as `attribution`. Receives the loaded data's status.
     */
    attributionExtra?: Snippet<[DataStatus]>;
    /**
     * Optional hard minimum limit for y-axis.
     */
    yMin?: number;

    /**
     * Optional hard maximum limit for y-axis.
     */
    yMax?: number;

    /**
     * Optional metric type for scale synchronization.
     */
    name?: string;

    /**
     * Whether to display charts in two columns on desktop.
     * @default true
     */
    twoColumns?: boolean;

    /**
     * Show only the maximum value label on each chart (no separate "most recent" label).
     * @default false
     */
    showMaxOnly?: boolean;
  }

  let {
    placeholders,
    loadData,
    formatValue: formatValueProp,
    formatAxisValue,
    yDomain: yDomainProp,
    xDomain: xDomainProp,
    colour: colourProp,
    darkColour: darkColourProp,
    attribution,
    attributionExtra,
    yMin,
    yMax,
    name,
    twoColumns = true,
    showMaxOnly = false
  }: SparklineVizProps = $props();

  // `hide=DESCRIPTION` / `hide=DATES` remove the description / "Last updated" line from every chart
  const getHiddenItems = getHiddenItemsContext();
  let showDescription = $derived(!getHiddenItems().has('DESCRIPTION'));
  let showLastUpdated = $derived(!getHiddenItems().has('DATES'));

  // Names the list of charts after the heading above them (e.g. "Capital city temperatures, list, 4 items").
  // Not set when the heading is hidden, so the list doesn't point at a missing element.
  const headingId = getHeadingIdContext();
  let listLabelledBy = $derived(getHiddenItems().has('TITLE') ? undefined : headingId);

  // Internal utility for synchronizing domains across instances
  let sharedExtents = $state<{ y: [number, number]; x: [number, number] } | undefined>();

  // Subscribe to shared extents from the broadcast channel
  $effect(() => {
    if (name && extentStores[name]) {
      const unsubscribe = extentStores[name].subscribe(value => {
        sharedExtents = value;
      });
      return unsubscribe;
    }
  });

  // Update shared extents based on local data
  $effect(() => {
    if (name && extentStores[name] && charts.length > 0) {
      const allYValues = charts.flatMap(chart => chart.chartData.map(point => point.y));
      const allXValues = charts.flatMap(chart => chart.chartData.map(point => point.x));

      const localYDomain = calculateDomain(allYValues);
      const localXDomain = calculateDomain(allXValues, 0);

      extentStores[name].update(current => {
        const nextY: [number, number] = [
          Math.min(current?.y[0] ?? Infinity, localYDomain[0]),
          Math.max(current?.y[1] ?? -Infinity, localYDomain[1])
        ];
        const nextX: [number, number] = [
          Math.min(current?.x[0] ?? Infinity, localXDomain[0]),
          Math.max(current?.x[1] ?? -Infinity, localXDomain[1])
        ];

        if (
          current?.y[0] === nextY[0] &&
          current?.y[1] === nextY[1] &&
          current?.x[0] === nextX[0] &&
          current?.x[1] === nextX[1]
        ) {
          return current;
        }

        return { y: nextY, x: nextX };
      });
    }
  });

  /**
   * Internal helper to calculate the domain for either X or Y axis.
   */
  function calculateBaseDomain(key: 'x' | 'y', padding: number) {
    const propDomain = key === 'x' ? xDomainProp : yDomainProp;
    const overrideDomain = key === 'x' ? overrides.xDomain : overrides.yDomain;

    // Determine the baseline domain
    let baseline: [number, number] = [0, 100];

    if (overrideDomain) {
      baseline = overrideDomain;
    } else if (propDomain) {
      baseline = propDomain;
    } else if (charts.length > 0) {
      const values = charts.flatMap(chart => chart.chartData.map(point => point[key]));
      baseline = calculateDomain(
        values,
        padding,
        key === 'y' ? 10 : 0,
        key === 'y' ? yMin : undefined,
        key === 'y' ? yMax : undefined
      );
    }

    // Merge with shared broadcasted extents if available
    if (sharedExtents?.[key]) {
      return [Math.min(baseline[0], sharedExtents[key][0]), Math.max(baseline[1], sharedExtents[key][1])] as [
        number,
        number
      ];
    }

    return baseline;
  }

  let xDomain = $derived(calculateBaseDomain('x', 0));
  let yDomain = $derived(calculateBaseDomain('y', 0.1));
  // Only a domain calculated from data can have label headroom. A set domain is drawn as given.
  let yHeadroom = $derived(overrides.yDomain || yDomainProp ? 0 : getLabelHeadroom(yDomain[1]));

  let charts = $state<
    Array<{
      name: string;
      chartData: Array<{ x: number; y: number }>;
    }>
  >([]);
  let clientHeight = $state(0);
  let status = $state('offscreen');

  let dataStatus = $state<DataStatus>({ ...DEFAULT_DATA_STATUS });
  const reportDataStatus = getDataStatusReporter();

  // Store overrides from loadData
  let overrides = $state<{
    yDomain?: [number, number];
    xDomain?: [number, number];
    formatValue?: (value: number) => string;
    colour?: string;
    darkColour?: string;
  }>({});

  let formatValue = $derived(overrides.formatValue ?? formatValueProp);
  let colour = $derived(overrides.colour ?? colourProp);
  let darkColour = $derived(overrides.darkColour ?? darkColourProp);

  // Create a derived version of charts that returns placeholders with empty names when data is loading
  let displayCharts = $derived(
    charts.length > 0
      ? charts
      : placeholders.map(placeholder => {
          const [name, override] = placeholder.split('|');
          return {
            name: override || '',
            chartData: []
          };
        })
  );

  $effect(() => {
    if (clientHeight) {
      emitResize(clientHeight);
    }
  });

  $effect(() => {
    if (status === 'inview') {
      untrack(async () => {
        const result = await loadData();
        charts = result.charts;
        $rawData = charts;
        dataStatus = result.status ?? { ...DEFAULT_DATA_STATUS };
        reportDataStatus(dataStatus);

        // Store overrides from the result
        overrides = {
          yDomain: result.yDomain,
          xDomain: result.xDomain,
          formatValue: result.formatValue,
          colour: result.colour,
          darkColour: result.darkColour
        };
      });
    }
  });
</script>

<div
  class="sparkline-viz"
  style:--weather-viz-colour={colour}
  style:--weather-viz-dark-colour={darkColour}
  bind:clientHeight
  use:intersectionObserver={{
    threshold: 0.1,
    onEnter: () => {
      status = 'inview';
    }
  }}
>
  <!--
    A list, so screen readers announce how many charts there are and where each one sits ("2 of 4").
    role="list" is needed because Safari/VoiceOver drop list semantics from a <ul> with list-style: none.
    aria-busy while the placeholder charts are empty, so they aren't read half-loaded.
  -->
  <ul
    role="list"
    class="charts"
    class:is-two-column={twoColumns}
    aria-labelledby={listLabelledBy}
    aria-busy={charts.length === 0}
  >
    {#each displayCharts as chart, i}
      <li style:--index={i}>
        <Chart
          name={chart.name}
          description={name}
          data={chart.chartData}
          {formatValue}
          {formatAxisValue}
          {yDomain}
          {yHeadroom}
          {xDomain}
          {showMaxOnly}
          {showDescription}
          {showLastUpdated}
        />
      </li>
    {/each}
  </ul>
  {#if attribution}
    <ABCAttribution>{#if dataStatus.usedLive}{attribution}{/if} {@render attributionExtra?.(dataStatus)}</ABCAttribution>
  {/if}
</div>

<style lang="scss">
  :global {
    * {
      margin: 0;
      padding: 0;
    }
    body {
      background: transparent;
    }
  }
  .sparkline-viz {
    container-type: inline-size;
    overflow: hidden;

    --theme-text: #000;
    --theme-label: #6e7787;
    --theme-grid: #f2f2f2;
    --theme-shadow: rgba(255, 255, 255, 0.75);
    --theme-tooltip-bg: white;
    /* Custom colours come from `<metric>Colour` / `<metric>DarkColour` url params, set by Sparklines */
    --weather-viz-metric-colour: var(--weather-viz-custom-colour, var(--weather-viz-colour));

    /* Scoped Dark Mode Overrides */
    &:global([data-scheme='dark']),
    :global([data-scheme='dark']) & {
      --theme-text: #eee;
      --theme-label: #a0aec0;
      --theme-grid: #4d4d4d;
      --theme-shadow: rgba(0, 0, 0, 0.75);
      --theme-tooltip-bg: #1a202c;
      --weather-viz-metric-colour: var(--weather-viz-custom-dark-colour, var(--weather-viz-dark-colour));
    }

    /* Force Light Mode (if nested) */
    &:global([data-scheme='light']),
    :global([data-scheme='light']) & {
      --theme-text: #000;
      --theme-label: #6e7787;
      --theme-grid: #f2f2f2;
      --theme-shadow: rgba(255, 255, 255, 0.75);
      --theme-tooltip-bg: white;
      --weather-viz-metric-colour: var(--weather-viz-custom-colour, var(--weather-viz-colour));
    }
  }
  .charts {
    list-style: none;
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    margin-bottom: 20px;
  }

  @container (min-width: 400px) {
    .charts.is-two-column {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
