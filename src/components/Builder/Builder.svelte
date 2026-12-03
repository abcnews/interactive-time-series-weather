<script lang="ts">
  import { BuilderStyleRoot, BuilderFrame, UpdateChecker, Typeahead, Loader } from '@abcnews/components-builder';
  import { onMount, tick } from 'svelte';
  import { LOCATIONS_URL } from '../../lib/util';
  import Sparklines from '../Sparklines/Sparklines.svelte';
  import LocationPicker from './LocationPicker.svelte';
  import GeoLocationPicker from './GeoLocationPicker/GeoLocationPicker.svelte';
  import { rawData } from '../Chart/lib/stores';
  import { provideDataStatus } from '../SparklineViz/dataStatus.svelte';
  import { DATA_START } from '../Sparklines/fetchData';
  const defaultParams = new URLSearchParams(location.hash.slice(1));
  // Initialize dynamic favicon
  import faviconUrl from './favicon.svg';
  import Favicon from '../Favicon/Favicon.svelte';
  import { metricProperties } from '../../lib/chartTypes';
  import { getRollingDateRange, parseRollingDays } from '../../lib/dateRange';
  import {
    appendMetricColours,
    hasCustomColour,
    parseMetricColours,
    type CustomColour,
    type MetricColours
  } from '../../lib/colour';
  import CustomColours from './CustomColours/CustomColours.svelte';
  import { CAPITAL_CITY_BOM_IDS } from '../ChartHeading/headingText';
  import { getEvergreenIframeUrl } from '../../lib/iframeUrl';
  import {
    BUILDER_DEFAULT_HIDDEN_ITEMS,
    parseHiddenItems,
    serialiseHiddenItems,
    type EmbedItem
  } from '../../lib/embedItems';

  /** The capital cities, which also gives the "Capital city …" heading */
  const DEFAULT_BOM_IDS = CAPITAL_CITY_BOM_IDS;

  const DEFAULT_ROLLING_DAYS = 5;
  const defaultStartDate = () => getRollingDateRange({ days: DEFAULT_ROLLING_DAYS }).startDate;
  const defaultEndDate = () => getRollingDateRange({ days: DEFAULT_ROLLING_DAYS }).endDate;

  /** An explicit empty `locations=` (after "Clear all") must stay empty, so only fall back to defaults when absent */
  const locationsFromParams = (params: URLSearchParams) =>
    (params.has('locations') ? params.get('locations')! : DEFAULT_BOM_IDS.join(',')).split(',').filter(Boolean);

  // What the chart below was made from, reported by its SparklineViz via context
  const dataStatus = provideDataStatus();

  let locations = $state(locationsFromParams(defaultParams));
  let vizType = $state(defaultParams.get('viz') || 'tempc');
  let hash = $state(window.location.hash.slice(1));
  let locationOptions = $state<{ value: string; label: string }[]>([]);
  let isLoading = $state(true);
  let startDate = $state(defaultParams.get('startDate') || defaultStartDate());
  let endDate = $state(defaultParams.get('endDate') || defaultEndDate());
  let scheme = $state(defaultParams.get('scheme') || 'auto');
  let isTwoColumn = $state(defaultParams.get('columns') !== '1');
  let isStandardArticle = $state(defaultParams.get('article') === '1');
  let geojson = $state();

  // Shown items: the title and dates are on by default, the description is off (`BUILDER_DEFAULT_HIDDEN_ITEMS`).
  // Unticked items go in the `hide` param (see `embedItems.ts`)
  const initialHiddenItems = parseHiddenItems(defaultParams.get('hide'), BUILDER_DEFAULT_HIDDEN_ITEMS);
  let showTitle = $state(!initialHiddenItems.has('TITLE'));
  let showDescription = $state(!initialHiddenItems.has('DESCRIPTION'));
  let showDates = $state(!initialHiddenItems.has('DATES'));
  let hiddenItems = $derived(
    new Set<EmbedItem>([
      ...(showTitle ? [] : ['TITLE' as const]),
      ...(showDescription ? [] : ['DESCRIPTION' as const]),
      ...(showDates ? [] : ['DATES' as const])
    ])
  );

  // Custom colours: off by default so embeds follow the metric colour and light/dark scheme
  const ALL_METRICS = Object.keys(metricProperties);
  /**
   * Kept for every metric (not just the current one) so switching chart type and back keeps the colour.
   * Only the current metric's colour is written to the url.
   */
  let metricColours = $state<MetricColours>(parseMetricColours({ params: defaultParams, metrics: ALL_METRICS }));
  let defaultMetricColours = $derived({
    light: metricProperties[vizType]?.colour?.toLowerCase() ?? '#000000',
    dark: metricProperties[vizType]?.darkColour?.toLowerCase() ?? '#ffffff'
  });

  /** Sets or clears (with undefined) the current metric's custom colours */
  function setCurrentMetricColour(customColour?: CustomColour) {
    const { [vizType]: _previousColour, ...otherColours } = metricColours;
    metricColours = hasCustomColour(customColour) ? { ...otherColours, [vizType]: customColour! } : otherColours;
  }

  // Date range: either fixed start/end dates, or a rolling window of the last N days (`days` url param)
  let isRolling = $state(parseRollingDays(defaultParams.get('days')) !== null);
  let rollingDaysInput = $state<number | null>(parseRollingDays(defaultParams.get('days')) ?? DEFAULT_ROLLING_DAYS);
  /** The number input can be empty or invalid mid-edit; fall back to 1 day rather than breaking the chart */
  let rollingDays = $derived(parseRollingDays(String(rollingDaysInput ?? '')) ?? 1);
  /** The dates the chart is drawn from, whichever mode is active */
  let chartRange = $derived(isRolling ? getRollingDateRange({ days: rollingDays }) : { startDate, endDate });

  /**
   * True while state is being restored from the url (back/forward). Any normalisation write that follows must
   * replace the history entry, otherwise the back button would get stuck re-pushing the entry we just left.
   */
  let isReplacingHistory = false;
  let hasWrittenHash = false;
  let daysDifference = $derived.by(() => {
    if (!chartRange.startDate || !chartRange.endDate) return 0;
    const start = new Date(chartRange.startDate);
    const end = new Date(chartRange.endDate);
    const diffTime = end.getTime() - start.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  });

  /** Legacy urls use station names (`Whyalla Aero|Whyalla`) rather than BOM IDs (`018120|Whyalla`); convert to the ID form */
  function resolveLocation(loc: string) {
    const [idOrName, override] = loc.split('|');
    const bomId = geojson?.features.find(f => f.properties.storyLabName?.toLowerCase() === idOrName.toLowerCase())
      ?.properties.bomId;
    if (!bomId) {
      return loc;
    }
    return override ? `${bomId}|${override}` : bomId;
  }

  let validLocations = $derived(
    locationOptions.length > 0 && geojson
      ? locations.map(resolveLocation).filter(loc => locationOptions.some(opt => opt.value === loc.split('|')[0]))
      : locations
  );

  const serialiseHash = (params: URLSearchParams) => params.toString().replace(/%7C/g, '|').replace(/%2C/g, ',');

  function loadFromIframeUrl() {
    const input = prompt('Paste an iframe URL to load its settings');
    const search = input?.split('?')[1];
    if (!input || !search) {
      return;
    }
    const params = new URLSearchParams(search);
    // Supports both current (BOM ID) and legacy (station name) locations
    if (params.has('locations')) {
      params.set('locations', params.get('locations')!.split(',').filter(Boolean).map(resolveLocation).join());
    }
    params.delete('abcnewsembedheight');
    // The hashchange handler applies the new settings
    window.location.hash = serialiseHash(params);
  }

  /** Restores builder state from url params (used for back/forward navigation) */
  function applyParams(params: URLSearchParams) {
    const nextLocations = locationsFromParams(params);
    if (nextLocations.join() !== locations.join()) {
      locations = nextLocations;
    }
    vizType = params.get('viz') || 'tempc';
    startDate = params.get('startDate') || defaultStartDate();
    endDate = params.get('endDate') || defaultEndDate();
    const nextRollingDays = parseRollingDays(params.get('days'));
    isRolling = nextRollingDays !== null;
    rollingDaysInput = nextRollingDays ?? DEFAULT_ROLLING_DAYS;
    scheme = params.get('scheme') || 'auto';
    isTwoColumn = params.get('columns') !== '1';
    isStandardArticle = params.get('article') === '1';
    metricColours = parseMetricColours({ params, metrics: ALL_METRICS });
    const nextHiddenItems = parseHiddenItems(params.get('hide'), BUILDER_DEFAULT_HIDDEN_ITEMS);
    showTitle = !nextHiddenItems.has('TITLE');
    showDescription = !nextHiddenItems.has('DESCRIPTION');
    showDates = !nextHiddenItems.has('DATES');
  }

  async function onHashChange() {
    const newHash = window.location.hash.slice(1);
    if (hash === newHash) {
      return;
    }
    hash = newHash;
    isReplacingHistory = true;
    applyParams(new URLSearchParams(newHash));
    await tick();
    isReplacingHistory = false;
  }

  $effect(() => {
    if (!startDate) {
      startDate = defaultStartDate();
    }
    if (!endDate) {
      endDate = defaultEndDate();
    }
  });

  onMount(async () => {
    // Fetch locations data
    try {
      const response = await fetch(LOCATIONS_URL);
      geojson = await response.json();

      // Transform geojson features into Typeahead format
      locationOptions = geojson.features
        .filter(feature => feature.properties.bomId)
        .map(feature => ({
          value: feature.properties.bomId,
          label: feature.properties.storyLabName
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    } finally {
      isLoading = false;
    }
  });

  $effect(() => {
    if (validLocations.length !== locations.length || validLocations.some((loc, i) => loc !== locations[i])) {
      locations = validLocations;
      return;
    }

    const params = new URLSearchParams();
    params.append('locations', locations.join());
    params.append('viz', vizType);
    // Rolling embeds only store the window size, so the embed works out fresh dates on every load
    if (isRolling) {
      params.append('days', String(rollingDays));
    } else {
      params.append('startDate', startDate);
      params.append('endDate', endDate);
    }
    if (scheme !== 'auto') {
      params.append('scheme', scheme);
    }
    if (!isTwoColumn) {
      params.append('columns', '1');
    }
    if (isStandardArticle) {
      params.append('article', '1');
    }
    appendMetricColours({ params, metricColours, metrics: [vizType] });
    // Always written, even when empty (`hide=`), because a missing param means a legacy iframe (title hidden)
    params.append('hide', serialiseHiddenItems(hiddenItems));
    const nextHash = serialiseHash(params);
    if (nextHash === window.location.hash.slice(1)) {
      hasWrittenHash = true;
      return;
    }
    hash = nextHash;
    // The first write only normalises the initial url, so it shouldn't add a history entry either
    if (isReplacingHistory || !hasWrittenHash) {
      history.replaceState(null, '', `#${nextHash}`);
    } else {
      window.location.hash = nextHash;
    }
    hasWrittenHash = true;
  });

  // The builder's hash holds the same params the embed reads from its query string
  let iframeUrl = $derived(getEvergreenIframeUrl({ query: hash }));
  function formatIsoWithTimezone(ts, tzHours) {
    const pad = n => String(n).padStart(2, '0');
    const abs = Math.abs(tzHours);
    const offset = `${tzHours < 0 ? '-' : '+'}${pad(Math.floor(abs))}${pad(Math.round((abs % 1) * 60))}`;
    return new Date(ts + tzHours * 3600000).toISOString().replace(/\.\d{3}Z$/, offset);
  }

  function csvExport() {
    const data = $rawData;
    if (!data || data.length === 0) {
      alert('No data available to export');
      return;
    }

    // Get all unique timestamps (x values) across all locations
    const timestamps = Array.from(new Set(data.flatMap(d => d.chartData.map(p => p.x)))).sort((a, b) => a - b);

    // Create header row
    const headers = ['Date', 'Date (AEST)', ...data.map(d => d.name)];
    const rows = [headers];

    // Create data rows
    timestamps.forEach(ts => {
      const row = [new Date(ts).toISOString(), formatIsoWithTimezone(ts, 10)];
      data.forEach(locationData => {
        const point = locationData.chartData.find(p => p.x === ts);
        row.push(point ? point.y.toString() : '');
      });
      rows.push(row);
    });

    // Convert to CSV string
    const csvContent = rows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');

    // Trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `weather-data-${vizType}-${chartRange.startDate}-to-${chartRange.endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
</script>

{#snippet Viz()}
  <div class="frame" data-scheme={scheme === 'auto' ? null : scheme}>
    {#key locations.join() + chartRange.startDate + chartRange.endDate + scheme + isTwoColumn}
      <Sparklines
        {vizType}
        {locations}
        startDate={chartRange.startDate}
        endDate={chartRange.endDate}
        twoColumns={isTwoColumn}
        {metricColours}
        {hiddenItems}
        {isStandardArticle}
      />
    {/key}
  </div>
{/snippet}

{#snippet Sidebar()}
  <fieldset class="chart-type">
    <legend>Chart type</legend>
    <div class="radio-group">
      {#each Object.entries(metricProperties) as [key, metric] (key)}
        <label>
          <input type="radio" name="vizType" value={key} bind:group={vizType} />
          {metric.name}
        </label>{' '}
      {/each}
    </div>
    <small>
      {metricProperties[vizType]?.editorialNotes}
    </small>
  </fieldset>
  <fieldset>
    <legend>Locations</legend>
    <small> Not all locations will have data. You can rename them with the edit button. </small>
    {#if isLoading}
      <Loader />
    {:else}
      <LocationPicker disabled={isLoading} values={locationOptions} bind:value={locations} {geojson} />
      <button disabled={locations.length === 0} onclick={() => (locations = [])}>Clear all</button>
    {/if}
  </fieldset>
  <fieldset>
    <legend>Date range</legend>
    <div class="radio-group">
      <label>
        <input type="radio" name="dateMode" value={false} bind:group={isRolling} />
        Fixed dates
      </label>
      <label>
        <input type="radio" name="dateMode" value={true} bind:group={isRolling} />
        Rolling
      </label>
    </div>
    {#if isRolling}
      <label>
        Last number of days
        <input type="number" min="1" step="1" bind:value={rollingDaysInput} />
      </label>
      <small>
        Always shows the last {rollingDays}
        {rollingDays === 1 ? 'day' : 'days'} up to now. Currently {chartRange.startDate} to {chartRange.endDate}.
      </small>
    {:else}
      <label>
        Start date
        <input type="date" min="2026-01-01" bind:value={startDate} />
      </label>
      <label>
        End date
        <input type="date" min="2026-01-02" bind:value={endDate} />
      </label>
    {/if}
    {#if daysDifference > 14}
      <small class="warning">
        ⚠️ Warning: Date range is &gt;2 weeks. Large date ranges cause slow loading and excessive data transfers.
      </small>
    {/if}
    {#if dataStatus.usedHistorical}
      <small class="warning">
        {#if metricProperties[vizType]?.historical?.maxMinPair}
          ⚠️ Dates before {DATA_START} use Bureau of Meteorology daily data (a maximum and minimum per day), and BOM attribution
          is added to the chart. Maximums are plotted at midday and minimums at midnight (AEST). These times do not match
          when the temperatures actually occurred.
        {:else}
          ⚠️ Dates before {DATA_START} use Bureau of Meteorology daily data (one point per day), and BOM attribution is added
          to the chart.
        {/if}
      </small>
    {/if}
    {#if dataStatus.hasMissingData}
      <small class="warning">
        ⚠️ Some BOM data is missing for these locations. The line is broken at missing days{metricProperties[vizType]
          ?.aggregate === 'cumulative'
          ? ', which are left out of the running total'
          : ''}.
      </small>
    {/if}
  </fieldset>
  <fieldset>
    <legend>Display</legend>
    <label>
      <input type="checkbox" bind:checked={isTwoColumn} />
      Two-columns on desktop
    </label>
    <label>
      <input type="checkbox" bind:checked={isStandardArticle} />
      Embed this in a standard article
    </label>
    <hr />
    <small>Show</small>
    <!-- builder__inline comes from BuilderStyleRoot -->
    <div class="builder__inline">
      <label>
        <input type="checkbox" bind:checked={showTitle} />
        Title
      </label>
      <label>
        <input type="checkbox" bind:checked={showDescription} />
        Units
      </label>
      <label>
        <input type="checkbox" bind:checked={showDates} />
        Last updated
      </label>
    </div>
    <hr />
    <small>Colour scheme. Leave on Auto unless you're embedding in an Odyssey.</small>
    <div class="radio-group">
      <label>
        <input type="radio" name="scheme" value="auto" bind:group={scheme} />
        Auto
      </label>
      <label>
        <input type="radio" name="scheme" value="dark" bind:group={scheme} />
        Dark
      </label>
      <label>
        <input type="radio" name="scheme" value="light" bind:group={scheme} />
        Light
      </label>
    </div>
  </fieldset>
  <CustomColours
    bind:colour={() => metricColours[vizType], setCurrentMetricColour}
    defaultColours={defaultMetricColours}
  />
  <fieldset>
    <legend>Iframe url</legend>
    <input readonly value={iframeUrl} />
  </fieldset>
  <fieldset>
    <legend>Tools</legend>
    <button onclick={loadFromIframeUrl}>Load from iframe URL</button>
    <GeoLocationPicker {geojson} onClick={newLocations => (locations = newLocations)} {locations} />
    <button onclick={csvExport}>Export as CSV</button>
  </fieldset>
  <UpdateChecker />
{/snippet}

<svelte:window onhashchange={onHashChange} />
<Favicon url={faviconUrl} />
<BuilderStyleRoot>
  <BuilderFrame {Viz} {Sidebar} />
</BuilderStyleRoot>

<style lang="scss">
  .frame {
    width: 100%;
    height: 100%;
    border: 0;
    position: relative;
    overflow: auto;
    padding: 1rem;
    border-radius: 1rem;

    &[data-scheme='dark'] {
      background: #121212;
      color: #eee;
    }
    &[data-scheme='light'] {
      background: #fff;
      color: #000;
    }
  }

  .chart-type label {
    white-space: nowrap;
  }

  .warning {
    color: #d73a49;
    font-weight: bold;
  }
</style>
