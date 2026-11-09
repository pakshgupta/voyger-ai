import { railClassOf, railFare, railFareRange } from './rail-fares';

/*
 * Expected values are worked by hand from Commercial Circular No. 1 of 2025
 * (basic fare at the slab), + 2 paise/km (26 Dec 2025), + reservation fee,
 * + superfast charge when asked, + 5% GST on AC classes, rounded up to ₹5.
 */
describe('railFare', () => {
  it('Sleeper, 500 km: 276 + 10 + 20 = 306, so ₹310', () => {
    expect(railFare('SL', 500)).toBe(310);
  });

  it('Sleeper charges at least 200 km', () => {
    // 126 basic at 200 km, + 2 paise x 50 km, + 20.
    expect(railFare('SL', 50)).toBe(150);
  });

  it('3AC, 1000 km: (1216 + 20 + 40) x 1.05 = 1339.8, so ₹1,340', () => {
    expect(railFare('3A', 1000)).toBe(1340);
  });

  it('adds the superfast charge, before GST', () => {
    // (1216 + 20 + 40 + 45) x 1.05 = 1387.05 -> 1390.
    expect(railFare('3A', 1000, { superfast: true })).toBe(1390);
  });

  it('2AC uses the peak fare, as popular trains do all year', () => {
    // (1743 + 20 + 50) x 1.05 = 1903.65 -> 1905.
    expect(railFare('2A', 1000)).toBe(1905);
  });

  it('steps up where the table does, above 300 km in AC', () => {
    expect(railFare('3A', 300)).toBeLessThan(railFare('3A', 310));
    expect(railFare('3A', 100)).toBe(railFare('3A', 300) - 5);
  });

  it('is never cheaper for a longer journey', () => {
    for (const cls of ['SL', 'CC', '3A', '2A', '1A'] as const) {
      let previous = 0;
      for (let km = 50; km <= 5000; km += 50) {
        const fare = railFare(cls, km);
        expect([cls, km, fare >= previous]).toEqual([cls, km, true]);
        previous = fare;
      }
    }
  });
});

describe('railFareRange', () => {
  it('Mumbai to Dehradun in 3AC is about what the Dehradun Express charges', () => {
    // 1380 km straight: about 1630 to 1820 km by rail.
    const range = railFareRange('3A', 1380);

    expect(range.railKm).toEqual({ low: 1628, high: 1822 });
    expect(range.low).toBeGreaterThan(1750);
    expect(range.low).toBeLessThan(1900);
    expect(range.high).toBeGreaterThan(range.low);
  });
});

describe('railClassOf', () => {
  it.each([
    ['Book 3AC; overnight trains run daily', '3A'],
    ['Sleeper class is cheapest', 'SL'],
    ['2AC for comfort', '2A'],
    ['AC chair car, day train', 'CC'],
    ['First AC if you can', '1A'],
    [null, '3A'],
  ])('%s -> %s', (note, cls) => {
    expect(railClassOf(note)).toBe(cls);
  });
});
