import { getContext, setContext } from 'svelte';
import type { EmbedItem } from './embedItems';

/**
 * Shares the hidden items (`hide` url param) from `Sparklines` down to every `SparklineViz`,
 * without passing them through each metric's wrapper component.
 */
const HIDDEN_ITEMS_KEY = Symbol('hiddenItems');

type GetHiddenItems = () => Set<EmbedItem>;

/** Pass a getter so changes (e.g. builder checkboxes) stay reactive */
export const setHiddenItemsContext = (getHiddenItems: GetHiddenItems) => setContext(HIDDEN_ITEMS_KEY, getHiddenItems);

/** Nothing is hidden when no parent set the context */
export const getHiddenItemsContext = (): GetHiddenItems =>
  getContext<GetHiddenItems | undefined>(HIDDEN_ITEMS_KEY) ?? (() => new Set());
