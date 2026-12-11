<script lang="ts">
  import { getContext } from 'svelte';
  import { AXIS_X_FONT_SIZE, estimateTextWidth } from '../lib/utils';

  let { class: className } = $props();
  const { xScale, height, width } = getContext<any>('LayerCake');

  /**
   * Format the date for the X axis labels.
   * e.g., "21 Mar"
   */
  const formatTick = (d: number | Date) => {
    const date = new Date(d);
    return date.toLocaleString('en-AU', { day: 'numeric', month: 'short' });
  };

  // Find every midnight local time within the chart's current domain
  let midnights = $derived.by(() => {
    const [min, max] = $xScale.domain();
    const result: number[] = [];
    const curr = new Date(min);

    // Normalize to the start of the day
    curr.setHours(0, 0, 0, 0);

    // If our start midnight is before the domain start, move to the next one
    if (curr.getTime() < min) {
      curr.setDate(curr.getDate() + 1);
    }

    while (curr.getTime() <= max) {
      result.push(curr.getTime());
      curr.setDate(curr.getDate() + 1);
    }

    return result;
  });

  // Every midnight gets a tick mark. Show fewer labels on smaller screens to prevent overlap.
  // We assume a minimum of ~80px is needed per "21 Mar" label for comfortable breathing room.
  let labelEvery = $derived.by(() => {
    const maxReasonableLabels = Math.max(1, Math.floor($width / 80));
    return Math.max(1, Math.ceil(midnights.length / maxReasonableLabels));
  });

  // Calculate text-anchor based on position to prevent edge clipping
  function getAnchor(tick: number) {
    const xPos = $xScale(tick);
    const halfLabel = estimateTextWidth(formatTick(tick), AXIS_X_FONT_SIZE) / 2;
    if (xPos < halfLabel) return 'start';
    if ($width - xPos < halfLabel) return 'end';
    return 'middle';
  }
</script>

<g class="{className || ''} axis" style:font-size="{AXIS_X_FONT_SIZE}px">
  {#each midnights as tick, i}
    {@const xPos = Math.round($xScale(tick))}
    <g class="tick" transform="translate({xPos}, {Math.round($height)})">
      <line y2="4" class="tick-mark"></line>
      {#if i % labelEvery === 0}
        <text y="20" text-anchor={getAnchor(tick)} class="tick-label">
          {formatTick(tick)}
        </text>
      {/if}
    </g>
  {/each}
</g>

<style>
  .tick-mark {
    stroke: var(--theme-label);
    stroke-width: 1px;
    shape-rendering: crispEdges;
  }
  .tick-label {
    fill: var(--theme-label);
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }
</style>
