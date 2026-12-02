import { describe, expect, it } from 'vitest';
import { getEvergreenIframeUrl } from './iframeUrl';

describe('getEvergreenIframeUrl', () => {
  it('uses the package name and major version, with settings in the query string', () => {
    expect(getEvergreenIframeUrl({ query: 'viz=tempc&hide=', packageName: 'my-package', version: '2.1.1' })).toBe(
      'https://www.abc.net.au/dat/news/live-iframes/my-package/2.x.x-latest.html?viz=tempc&hide=&abcnewsembedheight=600'
    );
  });
});
