# interactive-time-series-weather-map

Show weather data on a spike map. This is experimental, and mainly to test various techniques for other articles.

# Development

Uses Aunty@next. To release:

1. `npm run build`
2. `npm version patch`
3. `npx aunty release`

## Hiding items

The `hide` url param hides items, `|` separated (e.g. `hide=TITLE|DATES`). Names match interactive-isobands where it has the same item.

When `hide` is present, everything shows except the listed items. An empty `hide=` shows everything.

Without a `hide` param (legacy iframes), only `TITLE` is hidden.

The builder hides `DESCRIPTION` by default and always writes the `hide` param.

- `TITLE`: the heading and subheading. Every chart type has one, set in `metricProperties[].heading` and rendered by `ChartHeading`. When every location is a capital city (`CAPITAL_CITY_BOM_IDS`) it uses `capitalCitiesHeading` (e.g. "Capital city temperatures"), otherwise `heading` (e.g. "Temperatures"). The subheading shows units only where the description has them (temperature and wind gust).
- `DESCRIPTION`: the measurement type and units on each chart, e.g. "Temperature (degrees celsius)".
- `DATES`: the "Last updated" line on each chart.

## Standard article padding

`article=1` tells the embed it's in a standard News Web/News App article. The host gives those iframes a -2rem margin left and right on non-mobile breakpoints, so `NewsWebPadding` adds `2rem` padding back at the article's exact iframe widths.

Without `article=1` no padding is added. The builder writes it when "Embed this in a standard article" is ticked.

## Evergreen iframe

`aunty.useEvergreenIndex` is on, so each release updates a redirect to the latest release in the current major version:

`https://www.abc.net.au/dat/news/live-iframes/interactive-time-series-weather-map/2.x.x-latest.html`

- `?path=<folder>` redirects to a sub-folder of the release.
- Other query params and the hash are forwarded.

The builder's iframe url uses this redirect, built from the `name` and major `version` in package.json (`getEvergreenIframeUrl`). Settings stay in the query string, e.g. `2.x.x-latest.html?locations=…&viz=tempc&hide=DESCRIPTION&abcnewsembedheight=600`.

