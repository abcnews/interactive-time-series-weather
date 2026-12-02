import { name as PACKAGE_NAME, version as PACKAGE_VERSION } from '../../package.json';

const LIVE_IFRAMES_BASE_URL = 'https://www.abc.net.au/dat/news/live-iframes';

/**
 * The evergreen iframe url for the current major version. Aunty deploys to a folder named after the package
 * (`aunty.useEvergreenIndex`), so the name and major version come from package.json to stay in step with releases.
 * Settings stay in the query string, as they always have, so every release (old and new) can read them.
 * The redirect forwards the query string to the release.
 */
export const getEvergreenIframeUrl = ({
  query = '',
  packageName = PACKAGE_NAME,
  version = PACKAGE_VERSION
}: {
  query?: string;
  packageName?: string;
  version?: string;
}): string => {
  const [majorVersion] = version.split('.');
  return `${LIVE_IFRAMES_BASE_URL}/${packageName}/${majorVersion}.x.x-latest.html?${query}&abcnewsembedheight=600`;
};
