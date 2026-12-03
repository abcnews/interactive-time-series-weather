<script lang="ts">
  /**
   * @file Visually hidden table of readings for screen readers. The chart's SVG is hidden from them,
   * so this and the figure label are how they get the data.
   *
   * Each day is its own `<tbody>` with a `scope="rowgroup"` header, so the date is read once per day rather
   * than in every row. Each row's time is a `scope="row"` header, so the value is read with its time.
   */

  import { onMount } from 'svelte';
  import AccessibleHide from '../../AccessibleHide/AccessibleHide.svelte';
  import { formatRowLabel, getDatetimeAttribute, groupRowsByDay, selectTableRows } from '../lib/accessibility';
  import type { DataPoint } from '../lib/types';

  interface Props {
    data: DataPoint[];
    /** Names the table, e.g. "Temperature at Sydney" */
    caption: string;
    formatValue: (value: number) => string;
  }

  let { data, caption, formatValue }: Props = $props();
  let showTable = $state(false);
  let dayGroups = $derived(groupRowsByDay(selectTableRows(data)));

  // Defer rendering of the table to avoid blocking the main thread
  onMount(() => {
    const timer = setTimeout(() => {
      showTable = true;
    }, 100);

    return () => clearTimeout(timer);
  });
</script>

<AccessibleHide>
  {#if showTable}
    <table>
      <caption>{caption}, hourly readings by day, newest first</caption>
      <thead>
        <tr>
          <th scope="col">Time</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      {#each dayGroups as day (day.dayKey)}
        <tbody>
          <tr>
            <th scope="rowgroup" colspan="2"><time datetime={day.dayKey}>{day.dayLabel}</time></th>
          </tr>
          {#each day.rows as observation (observation)}
            <tr>
              <th scope="row">
                <time datetime={getDatetimeAttribute(observation)}>{formatRowLabel(observation)}</time>
              </th>
              <td>{formatValue(observation.y)}</td>
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
  {/if}
</AccessibleHide>
