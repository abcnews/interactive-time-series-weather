<script lang="ts">
  /**
   * @file Renders a simple chart for numeric time series data.
   *
   * A dumb component that accepts labels, data, and formatting options.
   * Uses LayerCake to create a chart with line, area, circles, and tooltips.
   */

  import { Html, LayerCake, Svg } from 'layercake';
  import { scaleLinear } from 'd3-scale';
  import { activeObservation, observationHandlingLeave } from './lib/stores';
  import Line from './Line/Line.svelte';
  import Area from './Area/Area.svelte';
  import Circle from './Circle/Circle.svelte';
  import ValueLabel from './ValueLabel/ValueLabel.svelte';
  import ActiveTooltip from './ActiveTooltip/ActiveTooltip.svelte';
  import InteractionLayer from './InteractionLayer/InteractionLayer.svelte';
  import ObservationsTable from './ObservationsTable/ObservationsTable.svelte';
  import AxisX from './AxisX/AxisX.svelte';
  import AxisY from './AxisY/AxisY.svelte';
  import { calculateDomain, estimateTextWidth } from './lib/utils';
  import { describeChart, describeSubject, formatPointValue } from './lib/accessibility';
  import type { DataPoint } from './lib/types';

  interface Props {
    /** The chart title displayed above the visualization (usually location) */
    name: string;
    /** The description (usually the measurement type and units)*/
    description: string;
    /** Overrides the screen reader summary. By default it is generated from the data (see describeChart). */
    altText?: string;
    /** Time series data points to visualize */
    data: DataPoint[];
    /** Formats y values for display in labels and tooltips. Defaults to plain number display */
    formatValue?: (value: number) => string;
    /** Formats y-axis tick labels. Defaults to `formatValue` */
    formatAxisValue?: (value: number) => string;
    /** Formats time for tooltip display. Defaults to locale-based day/month and time */
    formatTime?: (point: DataPoint) => string;
    /** Sets explicit y-axis bounds. When omitted, bounds are calculated from data min/max */
    yDomain?: [number, number];
    /** Blank space at the top of `yDomain` for the max label. The y-axis draws no ticks or lines in it. */
    yHeadroom?: number;
    /** Sets explicit x-axis bounds. When omitted, bounds are calculated from data min/max */
    xDomain?: [number, number];
    /** The height of the chart in pixels. Defaults to 150. */
    height?: number;
    /**
     * Show only the maximum value label, not the most recent one.
     * Intended for monotonic series (e.g. cumulative totals) where the max is the latest value.
     */
    showMaxOnly?: boolean;
    /** Show the description (measurement type and units) under the name. Defaults to true. */
    showDescription?: boolean;
    /** Show the "Last updated" line under the description. Defaults to true. */
    showLastUpdated?: boolean;
  }

  let {
    name,
    description,
    altText,
    data,
    formatValue = (v: number) => `${v}`,
    formatAxisValue = formatValue,
    formatTime = (d: DataPoint) => {
      // Daily summaries are dated, not timed. Parse as UTC so the viewer's timezone can't shift the day.
      if (d.dailySummary) {
        return new Date(`${d.dailySummary.date}T00:00:00Z`).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC'
        });
      }
      const date = new Date(d.x);
      return date.toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit'
      });
    },
    yDomain,
    yHeadroom = 0,
    xDomain,
    height = 150,
    showMaxOnly = false,
    showDescription = true,
    showLastUpdated = true
  }: Props = $props();

  const padding = { top: 2.5, right: 2.5, bottom: 25 };

  // Y values, used to size the y-axis labels when no yDomain is given
  let values = $derived(data.map(d => d.y));

  // Calculate primary and secondary data points
  // With showMaxOnly, ties go to the latest point so a flat tail (e.g. a dry spell in a cumulative total)
  // keeps the label at the end of the line rather than where the max was first reached.
  let primaryPoint = $derived(
    data.length > 0 ? data.reduce((max, d) => ((showMaxOnly ? d.y >= max.y : d.y > max.y) ? d : max), data[0]) : null
  );
  let secondaryPoint = $derived(data.length > 0 ? data[data.length - 1] : null);
  let hideSecondaryLabel = $derived(
    showMaxOnly ||
      (primaryPoint && secondaryPoint && Math.abs(data.indexOf(primaryPoint) - data.indexOf(secondaryPoint)) < 6)
  );

  let isActiveObservation = $derived($activeObservation !== null && data.includes($activeObservation as any));
  let activeDataPoint = $derived(isActiveObservation ? ($activeObservation as any as DataPoint) : null);

  /**
   * Close the popup when we click outside of the chart.
   */
  function onclick(e) {
    // If an Observation component is handling this leave event, ignore it here
    if ($observationHandlingLeave) {
      $observationHandlingLeave = false;
      return;
    }
    $observationHandlingLeave = false;
    $activeObservation = null;
  }

  let lastUpdated = $derived.by(() => data[data.length - 1]);

  // ----- Screen reader text -----
  // The SVG is hidden from screen readers. They get this summary as the figure label, then the readings table.
  let figureLabel = $derived(altText || describeChart({ name, description, data, formatValue, formatTime }));
  let tableCaption = $derived(describeSubject({ name, description }) || 'Readings');

  // Dynamic padding calculation based on label width estimation
  // Using 3 chars = 16px (~5.33px per char)
  // Plus 8px for label offset, no extra gutter to keep it tight.
  let leftPadding = $derived.by(() => {
    const domain = yDomain || calculateDomain(values, 0.1);
    const labels = [formatAxisValue(domain[0]), formatAxisValue(domain[1])];

    const maxWidth = Math.max(...labels.map(estimateTextWidth), 25);
    return Math.round(maxWidth + 8);
  });
  // Track when the chart is actually rendered and ready to be shown
  let isReady = $state(false);

  $effect(() => {
    if (data.length > 0 && !isReady) {
      // Wait for two frames to ensure the SVG children have processed their initial data
      // and the browser has performed its first layout.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          isReady = true;
        });
      });
    }
  });
</script>

<!-- Bubbled click handler that clears touch labels. Screen readers get the same data from the figure label and ObservationsTable. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="chart" {onclick}>
  <!-- svelte-ignore a11y_hidden -->
  <h2 class="chart__name" aria-hidden={!isReady ? 'true' : undefined}>{name || '\u00A0'}</h2>
  {#if showDescription}
    <p class="chart__description">{description}</p>
  {/if}
  {#if showLastUpdated}
    <!-- The &nbsp; holds the line's height while data loads, so the chart doesn't jump. Only used while empty, so it doesn't indent the text. -->
    <p class="chart__last-updated">
      {#if lastUpdated}Last updated {formatTime(lastUpdated)}{:else}&nbsp;{/if}
    </p>
  {/if}
  <div role="figure" class="chart__figure" class:is-ready={isReady} style:height="{height}px" aria-label={figureLabel}>
    {#if data.length > 0}
      <!-- The drawn chart is pointer-only and its axis/label text reads as loose numbers, so hide it. ObservationsTable carries the data. -->
      <div class="chart__visual" aria-hidden="true">
<<<<<<< HEAD
      <LayerCake
        {data}
        padding={{ ...padding, left: leftPadding }}
        x={d => d.x}
        y={d => d.y}
        {yDomain}
        {xDomain}
        yScale={scaleLinear().clamp(true).nice()}
        custom={{ formatAxisValue, yHeadroom }}
      >
        <Svg>
          <AxisX class="x-axis" />
          <AxisY class="y-axis" />
          <Area />
          <Line />
          <InteractionLayer
            {data}
            onenter={d => ($activeObservation = d)}
            onleave={() => ($activeObservation = null)}
          />
=======
        <LayerCake
          {data}
          padding={{ ...padding, left: leftPadding }}
          x={d => d.x}
          y={d => d.y}
          {yDomain}
          {xDomain}
          yScale={scaleLinear().clamp(true).nice()}
          custom={{ formatValue, yHeadroom }}
        >
          <Svg>
            <AxisX class="x-axis" />
            <AxisY class="y-axis" />
            <Area />
            <Line />
            <InteractionLayer
              {data}
              onenter={d => ($activeObservation = d)}
              onleave={() => ($activeObservation = null)}
            />
>>>>>>> 49601df (feat: font size tweaks)

            {#if !isActiveObservation && primaryPoint}
              <ValueLabel class="label-maximum" data={primaryPoint} value={formatValue(primaryPoint.y)} highlight />
              {#if secondaryPoint && !hideSecondaryLabel && secondaryPoint !== primaryPoint}
                <ValueLabel
                  class="label-most-recent"
                  data={secondaryPoint}
                  value={formatValue(secondaryPoint.y)}
                  alignment="below"
                  highlight
                />
              {/if}
            {/if}

            {#if isActiveObservation}
              <Circle class="active-marker" data={$activeObservation} />
            {:else if primaryPoint}
              <Circle class="circle-maximum" data={primaryPoint} />
              {#if secondaryPoint && !hideSecondaryLabel && secondaryPoint !== primaryPoint}
                <Circle class="circle-most-recent" data={secondaryPoint} />
              {/if}
            {/if}
          </Svg>
          <Html pointerEvents={false}>
            {#if isActiveObservation && activeDataPoint}
              <ActiveTooltip
                class="active-tooltip"
                data={activeDataPoint}
                value={formatPointValue(activeDataPoint, formatValue)}
                timeDisplay={formatTime(activeDataPoint)}
              />
            {/if}
          </Html>
        </LayerCake>
      </div>
      <ObservationsTable {data} caption={tableCaption} {formatValue} />
    {/if}
  </div>
</div>

<style>
  .chart {
    font-family: ABCSans;
    position: relative;
    z-index: 2;
  }
  .chart__figure {
    /* The gap above the chart lives here, not on the text, so it stays the same whichever lines are hidden */
    margin-top: 8px;
    width: 100%;
    min-height: 100px;
    overflow: hidden;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    /* LayerCake fills its parent, so this wrapper must too */
    .chart__visual {
      height: 100%;
    }
    :global(.layercake-container) {
      opacity: 0;
    }
    &.is-ready :global(.layercake-container) {
      animation: fadeIn 0.25s;
      animation-delay: calc(20ms * var(--index, 0));
      animation-duration: calc(400ms + 400ms * var(--index, 0));
      animation-fill-mode: forwards;
    }
  }
  .chart__name {
    font-size: 16px;
    font-style: normal;
    font-weight: 600;
    line-height: 135%;
    min-height: 1.35em;
    margin-bottom: 1px;
  }
  .chart__description {
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 135%; /* 16.2px */
  }
  .chart__last-updated {
    color: #6e7787;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 135%;
  }
  @media (min-width: 48em) {
    h2 {
      font-size: 18px;
    }
  }
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
</style>
