<script lang="ts">
  import MaximumGustKmh from './MaximumGustKmh.svelte';
  import PrecipitationSince9amMM from './PrecipitationSince9amMM.svelte';
  import RelativeHumidityPct from './RelativeHumidityPct.svelte';
  import RainCumulative from './RainCumulative.svelte';
  import TempCSparklineViz from './TempCSparklineViz.svelte';
  import NewsWebPadding from '../NewsWebPadding/NewsWebPadding.svelte';
  import ABCHeading from '../ABCHeading/ABCHeading.svelte';
  import type { MetricColours } from '../../lib/colour';
  import type { EmbedItem } from '../../lib/embedItems';
  import { metricProperties } from '../../lib/chartTypes';
  import { getHeadingText } from '../../lib/heading';
  import { setHiddenItemsContext } from '../../lib/hiddenItemsContext';

  interface Props {
    vizType: string;
    /** BOM IDs, optionally with a display name override (`040913|Brisbane`) */
    locations?: string[];
    startDate?: string;
    endDate?: string;
    twoColumns?: boolean;
    /** Custom colours keyed by metric, overriding the metric colour in light and dark mode */
    metricColours?: MetricColours;
    /** Items hidden with the `hide` url param, e.g. the heading (`TITLE`) or last updated dates (`DATES`) */
    hiddenItems?: Set<EmbedItem>;
  }

  let {
    vizType,
    locations = [],
    startDate = '',
    endDate = '',
    twoColumns = true,
    metricColours = {},
    hiddenItems = new Set()
  }: Props = $props();

  let customColour = $derived(metricColours[vizType]);

  // ---- Heading ----
  // Only metrics with heading text get one, e.g. "Capital city temperatures / Degrees celsius"
  let metricHeading = $derived(metricProperties[vizType]?.heading);
  let headingText = $derived(
    metricHeading && !hiddenItems.has('TITLE') ? getHeadingText({ heading: metricHeading, locations }) : null
  );

  // Chart-level items (e.g. last updated dates) are hidden inside each SparklineViz
  setHiddenItemsContext(() => hiddenItems);

  const vizComponents = {
    gust: MaximumGustKmh,
    humidity: RelativeHumidityPct,
    rainSince9am: PrecipitationSince9amMM,
    rainCumulative: RainCumulative,
    tempc: TempCSparklineViz
  };
  let ComponentToLoad = $derived(vizComponents[vizType]);
</script>

<!-- Custom colours are CSS variables, so SparklineViz can swap them for light/dark mode without prop drilling -->
<div
  class="colour-overrides"
  style:--weather-viz-custom-colour={customColour?.light}
  style:--weather-viz-custom-dark-colour={customColour?.dark}
>
  <NewsWebPadding>
    {#if headingText}
      <ABCHeading {...headingText} />
    {/if}
    {#if ComponentToLoad}
      <ComponentToLoad {locations} {startDate} {endDate} {twoColumns} />
    {:else}
      <p>viz=${JSON.stringify(vizType)} not found. Must be one of {Object.keys(vizComponents)}</p>
    {/if}
  </NewsWebPadding>
</div>

<style>
  .colour-overrides {
    display: contents;
  }
</style>
