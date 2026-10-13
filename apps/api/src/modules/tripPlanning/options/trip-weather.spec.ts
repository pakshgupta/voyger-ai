import { toWeatherDays } from './trip-weather';
import { parseListedPrice } from './trip-options.service';

describe('toWeatherDays', () => {
  it('maps daily rows, skipping incomplete ones, shifting archive years', () => {
    expect(
      toWeatherDays(
        {
          time: ['2025-11-20', '2025-11-21'],
          weather_code: [61, null],
          temperature_2m_max: [14.6, 15],
          temperature_2m_min: [8.2, 9],
          precipitation_sum: [3.1, 0],
        },
        1,
      ),
    ).toEqual([
      {
        date: '2026-11-20',
        tempMax: 15,
        tempMin: 8,
        precipitation: 3.1,
        precipitationChance: undefined,
        code: 61,
      },
    ]);
  });
});

describe('parseListedPrice', () => {
  it.each([
    ['$271', 271],
    ['₹12,450', 12450],
    ['€1.234', 1234],
    ['$1,234.50', 1234],
    ['$120 - $180', 120],
    [undefined, undefined],
    ['Check price', undefined],
  ])('%s -> %s', (display, expected) => {
    expect(parseListedPrice(display)).toBe(expected);
  });
});
