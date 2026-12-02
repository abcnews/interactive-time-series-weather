# interactive-time-series-weather-map

Show weather data on a spike map. This is experimental, and mainly to test various techniques for other articles.

# Development

Uses Aunty@next. To release:

1. `npm run build`
2. `npm version patch`
3. `npx aunty release`

## Hiding items

The `hide` url param hides items, `|` separated (e.g. `hide=TITLE|DATES`). Names match interactive-isobands where it has the same item.

- `TITLE`: the heading and subheading. Only temperature charts have one: "Capital city temperatures" when every location is a capital city (`CAPITAL_CITY_BOM_IDS`), otherwise "Temperatures".
- `DESCRIPTION`: the measurement type and units on each chart, e.g. "Temperature (degrees celsius)".
- `DATES`: the "Last updated" line on each chart.

## Evergreen iframe

`aunty.useEvergreenIndex` is on, so each release updates a redirect to the latest release in the current major version:

`https://www.abc.net.au/dat/news/live-iframes/interactive-time-series-weather-map/2.x.x-latest.html`

- `?path=<folder>` redirects to a sub-folder of the release.
- Other query params and the hash are forwarded.

