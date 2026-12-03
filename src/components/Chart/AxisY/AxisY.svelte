<script lang="ts">
  import { getContext } from 'svelte';

  let { class: className } = $props();
  const { yScale, width, height, custom } = getContext<any>('LayerCake');

  /**
   * Raw number formatting for Y axis.
   */
  const formatTick = (d: number) => $custom.formatValue(d);

  // The axis is boxed in from the domain min to the visible max. Anything above the visible max is
  // label headroom: blank space for the max label, with no ticks or lines.
  let visibleDomain = $derived.by((): [number, number] => {
    const [domainMin, domainMax] = $yScale.domain();
    return [domainMin, domainMax - ($custom.yHeadroom ?? 0)];
  });

  // Ticks come from the visible range only, so the headroom doesn't change their spacing
  let ticks = $derived($yScale.copy().domain(visibleDomain).ticks(4));

  // Ensure the top and bottom of the visible range are included to "box it in"
  let displayTicks = $derived.by(() => {
    const [visibleMin, visibleMax] = visibleDomain;
    const hasMin = ticks.some(t => Math.abs(t - visibleMin) < 1e-6);
    const hasMax = ticks.some(t => Math.abs(t - visibleMax) < 1e-6);

    let result = [...ticks];
    if (!hasMin) result.push(visibleMin);
    if (!hasMax) result.push(visibleMax);

    return result.sort((a, b) => a - b);
  });

  let boxTop = $derived(Math.round($yScale(visibleDomain[1])));

  function isBoundary(tick: number) {
    const [min, max] = visibleDomain;
    return Math.abs(tick - min) < 1e-6 || Math.abs(tick - max) < 1e-6;
  }
</script>

<g class="{className || ''} axis">
  <!-- Seamless box vertical lines -->
  <line x1="0" y1={boxTop} x2="0" y2={Math.round($height)} class="box-line"></line>
  <line x1={Math.round($width)} y1={boxTop} x2={Math.round($width)} y2={Math.round($height)} class="box-line"></line>

  {#each displayTicks as tick}
    <g class="tick" transform="translate(0, {Math.round($yScale(tick))})">
      <!-- Grid line / Horizontal box edge -->
      <line x2={Math.round($width)} class={isBoundary(tick) ? 'box-line' : 'grid-line'}></line>
      <text x="-8" dy="4" text-anchor="end" class="tick-label">
        {formatTick(tick)}
      </text>
    </g>
  {/each}
</g>

<style>
  .tick-label {
    fill: var(--theme-label);
    font-size: 8px;
    font-style: normal;
    font-weight: 400;
    line-height: 15px; /* 187.5% */
  }
  line {
    fill: none;
    shape-rendering: crispEdges; /* Ensure lines are sharp and touch perfectly */
    stroke-linecap: square;
  }
  .box-line {
    stroke: var(--theme-axis);
    stroke-width: 1px;
  }
  .grid-line {
    stroke: var(--theme-grid);
    stroke-width: 1px;
  }
</style>
