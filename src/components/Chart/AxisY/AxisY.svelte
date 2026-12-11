<script lang="ts">
  import { getContext } from 'svelte';
  import { AXIS_Y_FONT_SIZE } from '../lib/utils';

  let { class: className } = $props();
  const { yScale, width, custom } = getContext<any>('LayerCake');

  const formatTick = (d: number) => $custom.formatAxisValue(d);

  // The axis runs from the domain min to the visible max. Anything above the visible max is
  // label headroom: blank space for the max label, with no ticks or lines.
  let visibleDomain = $derived.by((): [number, number] => {
    const [domainMin, domainMax] = $yScale.domain();
    return [domainMin, domainMax - ($custom.yHeadroom ?? 0)];
  });

  // Ticks come from the visible range only, so the headroom doesn't change their spacing
  let ticks = $derived($yScale.copy().domain(visibleDomain).ticks(4));

  // Ensure the top and bottom of the visible range are always labelled
  let displayTicks = $derived.by(() => {
    const [visibleMin, visibleMax] = visibleDomain;
    const hasMin = ticks.some(t => Math.abs(t - visibleMin) < 1e-6);
    const hasMax = ticks.some(t => Math.abs(t - visibleMax) < 1e-6);

    let result = [...ticks];
    if (!hasMin) result.push(visibleMin);
    if (!hasMax) result.push(visibleMax);

    return result.sort((a, b) => a - b);
  });
</script>

<g class="{className || ''} axis" style:font-size="{AXIS_Y_FONT_SIZE}px">
  {#each displayTicks as tick, i}
    <g class="tick" transform="translate(0, {Math.round($yScale(tick))})">
      <!-- No grid line on the lowest tick, only its label -->
      {#if i > 0}
        <line x2={Math.round($width)} class="grid-line"></line>
      {/if}
      <!-- Hide the label when the lowest tick is zero. Zero above a negative minimum keeps its label. -->
      {#if !(i === 0 && tick === 0)}
        <text x="-8" dy="0.35em" text-anchor="end" class="tick-label">
          {formatTick(tick)}
        </text>
      {/if}
    </g>
  {/each}
</g>

<style>
  .tick-label {
    fill: var(--theme-label);
    font-style: normal;
    font-weight: 400;
  }
  line {
    fill: none;
    shape-rendering: crispEdges; /* Ensure lines are sharp */
    stroke-linecap: square;
  }
  .grid-line {
    stroke: var(--theme-grid);
    stroke-width: 1px;
  }
</style>
