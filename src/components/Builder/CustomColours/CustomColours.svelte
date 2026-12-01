<script lang="ts">
  import { hasCustomColour, type ColourMode, type CustomColour } from '../../../lib/colour';

  interface Props {
    /** The current metric's custom colours; a missing mode uses the default */
    colour?: CustomColour;
    /** The current metric's default `#rrggbb` colours, shown in the pickers until a custom one is picked */
    defaultColours: Record<ColourMode, string>;
  }

  let { colour = $bindable(), defaultColours }: Props = $props();

  // Controls start hidden so most embeds keep the default colours, unless this chart already has custom ones
  let isExpanded = $state(hasCustomColour(colour));

  const swatches: { mode: ColourMode; label: string }[] = [
    { mode: 'light', label: 'Light' },
    { mode: 'dark', label: 'Dark' }
  ];

  /** Colour pickers only accept #rrggbb, so drop any alpha from a custom colour pasted into the url */
  const swatchColour = (mode: ColourMode) => colour?.[mode]?.match(/^#[0-9a-f]{6}/i)?.[0] ?? defaultColours[mode];
</script>

<fieldset>
  <legend>
    Custom colours
    <button
      class="clear"
      title="Clear custom colours"
      aria-label="Clear custom colours"
      disabled={!hasCustomColour(colour)}
      onclick={() => (colour = undefined)}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"
        />
      </svg>
    </button>
  </legend>

  {#if !isExpanded}
    <button onclick={() => (isExpanded = true)}>Customise</button>
  {:else}
    <div class="swatches">
      {#each swatches as { mode, label } (mode)}
        <label>
          {label}
          <input
            type="color"
            value={swatchColour(mode)}
            oninput={e => (colour = { ...colour, [mode]: e.currentTarget.value })}
          />
        </label>
      {/each}
    </div>
  {/if}
</fieldset>

<style>
  legend {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .clear {
    display: inline-flex;
    padding: 0.2rem;
    line-height: 0;
  }

  .swatches {
    display: flex;
    gap: 1rem;
  }

  /* Label text sits above its input */
  .swatches label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
</style>
