<script lang="ts">
  /**
   * @file Displays a value label positioned at a data point location.
   *
   * A native SVG component used for static labels (High/Low points).
   */
  import { getContext } from 'svelte';

  interface Props {
    data: any;
    value: string; // Formatted value string (e.g., "25km/h")
    alignment?: 'above' | 'below';
    highlight?: boolean;
    class: string;
  }

  let { data, value, alignment = 'above', highlight = false, class: className }: Props = $props();

  let textEl = $state<SVGTextElement | null>(null);
  let width = $state(0);
  let height = $state(0);
  const { xGet, yGet, width: chartWidth, height: chartHeight } = getContext<any>('LayerCake');

  const margin = 4;

  // Persistent state for horizontal alignment flips
  let hAlign = $state<'center' | 'left' | 'right'>('center');

  // Vertical alignment is derived, not stateful: a point's height doesn't wobble the way its x position does,
  // and the chart has no size on first render, so a one-way flip made then would stick for good.
  // Use the preferred side when the label fits there (or fits nowhere), otherwise the other side.
  let vAlign = $derived.by((): 'above' | 'below' => {
    const y = $yGet(data);
    const h = height || 15;
    const fitsAbove = y - h - margin >= 0;
    const fitsBelow = y + h + margin <= $chartHeight;

    if (alignment === 'above') return fitsAbove || !fitsBelow ? 'above' : 'below';
    return fitsBelow || !fitsAbove ? 'below' : 'above';
  });

  // Measure SVG text dimensions
  $effect(() => {
    if (textEl) {
      const bbox = textEl.getBBox();
      width = bbox.width;
      height = bbox.height;
    }
  });

  // Monitor horizontal boundaries and trigger stateful flips. Don't derive this because we
  // want our labels to stay stable rather than flipping all over the place as
  // the values themselves flip-flop.
  $effect(() => {
    const x = $xGet(data);
    const w = width || 40;

    if (hAlign === 'center') {
      if (x - w / 2 < 0) hAlign = 'right';
      else if (x + w / 2 > $chartWidth) hAlign = 'left';
    } else if (hAlign === 'right') {
      if (x + w + margin > $chartWidth) hAlign = 'left';
      else if (x > 50 && x < $chartWidth - 50) hAlign = 'center';
    } else if (hAlign === 'left') {
      if (x - w - margin < 0) hAlign = 'right';
      else if (x > 50 && x < $chartWidth - 50) hAlign = 'center';
    }
  });

  // Derived anchor properties for SVG text
  let textAnchor = $derived(hAlign === 'left' ? 'end' : hAlign === 'right' ? 'start' : 'middle');
  let dominantBaseline = $derived(vAlign === 'above' ? 'auto' : 'hanging');
  let dx = $derived(hAlign === 'left' ? -margin : hAlign === 'right' ? margin : 0);
  let dy = $derived(vAlign === 'above' ? -margin : margin);
</script>

<g class="{className || ''} value-label" class:highlight>
  <text
    bind:this={textEl}
    x={$xGet(data)}
    y={$yGet(data)}
    {dx}
    {dy}
    text-anchor={textAnchor}
    dominant-baseline={dominantBaseline}
  >
    {value}
  </text>
</g>

<style>
  .value-label text {
    fill: var(--theme-text);
    stroke: var(--theme-shadow);
    stroke-width: 3px;
    paint-order: stroke fill;
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 135%;
    transition: all 0.2s ease;
    pointer-events: none;
    -webkit-font-smoothing: antialiased;
  }

  /* Max and most recent labels are bold so they stand out */
  .highlight text {
    font-weight: 700;
  }
</style>
