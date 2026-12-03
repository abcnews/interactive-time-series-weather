<script lang="ts">
  import MaximumGustKmh from './MaximumGustKmh.svelte';
  import PrecipitationSince9amMM from './PrecipitationSince9amMM.svelte';
  import RelativeHumidityPct from './RelativeHumidityPct.svelte';
  import RainCumulative from './RainCumulative.svelte';
  import TempCSparklineViz from './TempCSparklineViz.svelte';
  import NewsWebPadding from '../NewsWebPadding/NewsWebPadding.svelte';
  import ChartHeading from '../ChartHeading/ChartHeading.svelte';
  import type { MetricColours } from '../../lib/colour';
  import type { EmbedItem } from '../../lib/embedItems';
  import { setHiddenItemsContext } from '../../lib/hiddenItemsContext';
  import { setHeadingIdContext } from '../../lib/headingIdContext';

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
    /** Embedded in a standard article (`article=1` url param), which needs padding to undo the host's negative margin */
    isStandardArticle?: boolean;
  }

  let {
    vizType,
    locations = [],
    startDate = '',
    endDate = '',
    twoColumns = true,
    metricColours = {},
    hiddenItems = new Set(),
    isStandardArticle = false
  }: Props = $props();

  let customColour = $derived(metricColours[vizType]);

  // The heading (TITLE) and chart-level items (e.g. last updated dates) read this to hide themselves
  setHiddenItemsContext(() => hiddenItems);

  // ChartHeading puts this id on the heading, and SparklineViz names its list of charts with it.
  // Unique per instance, as the builder can show more than one embed on a page.
  const instanceId = $props.id();
  setHeadingIdContext(`${instanceId}-heading`);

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
  <NewsWebPadding {isStandardArticle}>
    <ChartHeading {vizType} {locations} />
    {#if ComponentToLoad}
      <ComponentToLoad {locations} {startDate} {endDate} {twoColumns} />
    {:else}
      <p>viz={JSON.stringify(vizType)} not found. Must be one of {Object.keys(vizComponents)}</p>
    {/if}
  </NewsWebPadding>
</div>

<style>
  .colour-overrides {
    display: contents;
  }
</style>
