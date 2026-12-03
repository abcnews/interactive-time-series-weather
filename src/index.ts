import acto from '@abcnews/alternating-case-to-object';
import { whenDOMReady } from '@abcnews/env-utils';
import { getMountValue, selectMounts } from '@abcnews/mount-utils';
import { mount } from 'svelte';
import Sparklines from './components/Sparklines/Sparklines.svelte';
import { initDarkModeIframe } from '@abcnews/components-storylab';
import { getDateRangeFromParams } from './lib/dateRange';
import { parseMetricColours } from './lib/colour';
import { metricProperties } from './lib/chartTypes';
import { parseHiddenItems } from './lib/embedItems';

initDarkModeIframe();

whenDOMReady.then(async () => {
  const [sparklineMountEl] = selectMounts('interactivetimeseriesweathersparkline');

  if (sparklineMountEl) {
    const params = new URLSearchParams(location.search);
    const vizType = params.get('viz') || '';
    const locationParams = params.get('locations') || '040913,066022,086282,023034';
    const locations = locationParams.split(',');
    // Rolling (`days`) embeds work out their dates on every page load, so they stay current
    const { startDate, endDate } = getDateRangeFromParams(params);

    mount(Sparklines, {
      target: sparklineMountEl,
      props: {
        vizType,
        locations,
        startDate,
        endDate,
        metricColours: parseMetricColours({ params, metrics: Object.keys(metricProperties) }),
        hiddenItems: parseHiddenItems(params.get('hide')),
        isStandardArticle: params.get('article') === '1'
      }
    });
  }

  const [builderMountEl] = selectMounts('interactivetimeseriesweatherbuilder');

  if (builderMountEl) {
    const appProps = acto(getMountValue(builderMountEl));
    const builderModule = await import(/* webpackChunkName: "builder" */ './components/Builder/Builder.svelte');
    mount(builderModule.default, {
      target: builderMountEl,
      props: appProps
    });
  }
});