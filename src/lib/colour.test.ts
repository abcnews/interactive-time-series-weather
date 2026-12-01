import { describe, expect, it } from 'vitest';
import { appendMetricColours, parseColourParam, parseMetricColours, serialiseColourParam } from './colour';

describe('parseColourParam', () => {
  it('accepts hex with or without #', () => {
    expect(parseColourParam('FF0000')).toBe('#ff0000');
    expect(parseColourParam('#ff000040')).toBe('#ff000040');
    expect(parseColourParam('f00')).toBe('#f00');
  });

  it('ignores missing or invalid values', () => {
    expect(parseColourParam(null)).toBeUndefined();
    expect(parseColourParam('')).toBeUndefined();
    expect(parseColourParam('ff00')).toBe('#ff00');
    expect(parseColourParam('ff00000')).toBeUndefined();
    expect(parseColourParam('red; background: url(x)')).toBeUndefined();
  });
});

describe('serialiseColourParam', () => {
  it('drops the #', () => {
    expect(serialiseColourParam('#ff0000')).toBe('ff0000');
  });
});

describe('parseMetricColours / appendMetricColours', () => {
  const metrics = ['tempc', 'gust', 'humidity'];

  it('reads light and dark params per metric, skipping missing and invalid ones', () => {
    const params = new URLSearchParams(
      'tempcColour=ff0000&humidityDarkColour=0000ff&gustColour=nope&otherColour=00ff00'
    );
    expect(parseMetricColours({ params, metrics })).toEqual({
      tempc: { light: '#ff0000' },
      humidity: { dark: '#0000ff' }
    });
  });

  it('round trips through url params', () => {
    const params = new URLSearchParams();
    appendMetricColours({
      params,
      metricColours: { tempc: { light: '#ff0000', dark: '#ff8080' }, gust: { light: '#00ff00' } },
      metrics: ['tempc']
    });
    expect(params.toString()).toBe('tempcColour=ff0000&tempcDarkColour=ff8080');
    expect(parseMetricColours({ params, metrics })).toEqual({ tempc: { light: '#ff0000', dark: '#ff8080' } });
  });
});
