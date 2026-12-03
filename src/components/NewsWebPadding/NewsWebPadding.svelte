<script lang="ts">
  /**
   * @file
   * News Web and News App give iframes in a standard article a -2rem margin left and right on non-mobile breakpoints.
   * This adds the padding back, but only when the embed says it's in a standard article (`article=1` url param),
   * because other layouts can land on the same iframe widths without the negative margin.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    /** The embed is in a standard article, so the host adds a -2rem margin at these widths */
    isStandardArticle?: boolean;
    children?: Snippet;
  }

  let { isStandardArticle = false, children }: Props = $props();
</script>

<div class="news-web-padding" class:is-standard-article={isStandardArticle}>
  {@render children?.()}
</div>

<style lang="scss">
  /* only when the iframe is exactly these widths, which are the standard article's non-mobile column widths */
  @media (width: 678px), (width: 552px), (width: 608px), (width: 752px), (width: 702px), (width: 590px) {
    .news-web-padding.is-standard-article {
      padding: 0 2rem;
    }
  }
</style>
