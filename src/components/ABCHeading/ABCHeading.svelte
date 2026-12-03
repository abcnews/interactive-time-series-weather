<script lang="ts">
  /**
   * @file The centred heading and optional subheading above the charts.
   */
  interface Props {
    heading: string;
    /** Smaller line under the heading, e.g. units */
    subheading?: string;
    /** Id for the heading, so other elements (e.g. the list of charts) can be named by it */
    id?: string;
  }

  let { heading, subheading, id }: Props = $props();
</script>

<header class="abc-heading">
  <!-- An h1 because the graphic lives in an iframe, so this is the top heading of its own document. Charts use h2. -->
  <h1 class="abc-heading__heading" {id}>{heading}</h1>
  {#if subheading}
    <p class="abc-heading__subheading">{subheading}</p>
  {/if}
</header>

<style>
  /*
   * From Figma: centred, the same at every width. Colour is inherited (text primary) so the host page
   * controls it, including dark mode.
   */
  .abc-heading {
    box-sizing: border-box;
    /* 24px gap to the charts below, per Figma */
    margin: 0 0 24px;
    color: inherit;
    font-family: abcsans, 'fallback sans', sans-serif;
    font-style: normal;
    text-align: center;
  }

  /* ABC "Heading Bold/sm" */
  .abc-heading__heading {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.25;
    text-wrap: balance;
  }

  /* ABC "Text Regular/md" */
  .abc-heading__subheading {
    margin: 0;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.5;
  }
</style>
