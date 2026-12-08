/**
 * @file
 * Sets the iframe's colour scheme before anything mounts. Imported first by iframe.ts, so it never runs on the
 * builder page (which loads index.ts directly) or on a host page.
 *
 * `initDarkModeIframe` sets `data-scheme="light|dark"` (from the parent's postMessage, Odyssey's `dark=` URL param,
 * or `prefers-color-scheme`) and keeps it up to date. It also makes <html> transparent with a matching
 * `color-scheme`, which Safari needs to keep the iframe transparent. CSS targets `[data-scheme='dark']`.
 */
import { initDarkModeIframe } from '@abcnews/components-storylab';

initDarkModeIframe();
