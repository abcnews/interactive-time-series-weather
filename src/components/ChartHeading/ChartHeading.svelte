<script lang="ts">
  /**
   * @file The heading above the charts for a metric, e.g. "Capital city temperatures / Degrees celsius".
   * Picks the capital cities wording when every location is a capital, and hides itself with `hide=TITLE`.
   */
  import ABCHeading from '../ABCHeading/ABCHeading.svelte';
  import { metricProperties } from '../../lib/chartTypes';
  import { getHiddenItemsContext } from '../../lib/hiddenItemsContext';
  import { getHeadingText } from './headingText';
  import { getHeadingIdContext } from '../../lib/headingIdContext';

  interface Props {
    /** Metric key from `metricProperties`, e.g. `tempc` */
    vizType: string;
    /** BOM IDs, optionally with a display name override (`040913|Brisbane`) */
    locations?: string[];
  }

  let { vizType, locations = [] }: Props = $props();

  const getHiddenItems = getHiddenItemsContext();
  const headingId = getHeadingIdContext();

  let metricHeading = $derived(metricProperties[vizType]?.heading);
  let headingText = $derived(
    metricHeading && !getHiddenItems().has('TITLE') ? getHeadingText({ heading: metricHeading, locations }) : null
  );
</script>

{#if headingText}
  <ABCHeading {...headingText} id={headingId} />
{/if}
