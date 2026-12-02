import { describe, expect, it } from 'vitest';
import { getHeadingText, isAllCapitalCities } from './headingText';

const heading = { heading: 'Temperatures', capitalCitiesHeading: 'Capital city temperatures', subheading: 'Degrees celsius' };

describe('isAllCapitalCities', () => {
  it('is true for capital stations, including renamed ones', () => {
    expect(isAllCapitalCities(['040913', '066214|Sydney', '066022'])).toBe(true);
  });

  it('is false when any station is not a capital, or there are none', () => {
    expect(isAllCapitalCities(['040913', '018120'])).toBe(false);
    expect(isAllCapitalCities([])).toBe(false);
  });
});

describe('getHeadingText', () => {
  it('uses the capital cities heading only when every location is a capital', () => {
    expect(getHeadingText({ heading, locations: ['040913', '086282'] })).toEqual({
      heading: 'Capital city temperatures',
      subheading: 'Degrees celsius'
    });
    expect(getHeadingText({ heading, locations: ['040913', '018120'] }).heading).toBe('Temperatures');
  });
});
