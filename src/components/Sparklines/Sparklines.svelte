<script lang="ts">
  import MaximumGustKmh from './MaximumGustKmh.svelte';
  import PrecipitationSince9amMM from './PrecipitationSince9amMM.svelte';
  import RelativeHumidityPct from './RelativeHumidityPct.svelte';
  import RainCumulative from './RainCumulative.svelte';
  import TempCSparklineViz from './TempCSparklineViz.svelte';
  import NewsWebPadding from '../NewsWebPadding/NewsWebPadding.svelte';
  import type { MetricColours } from '../../lib/colour';

  interface Props {
    vizType: string;
    /** BOM IDs, optionally with a display name override (`040913|Brisbane`) */
    locations?: string[];
    startDate?: string;
    endDate?: string;
    twoColumns?: boolean;
    /** Custom colours keyed by metric, overriding the metric colour in light and dark mode */
    metricColours?: MetricColours;
  }

  let { vizType, locations = [], startDate = '', endDate = '', twoColumns = true, metricColours = {} }: Props = $props();

  let customColour = $derived(metricColours[vizType]);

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
