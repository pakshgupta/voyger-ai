import { tripPreview, type PreviewDeps } from './trip-preview';

const PLACES: Record<
  string,
  { latitude: number; longitude: number; country: string }
> = {
  Delhi: { latitude: 28.6139, longitude: 77.209, country: 'IN' },
  Mussoorie: { latitude: 30.4598, longitude: 78.0644, country: 'IN' },
  Dehradun: { latitude: 30.3165, longitude: 78.0322, country: 'IN' },
  Bangkok: { latitude: 13.7563, longitude: 100.5018, country: 'TH' },
};

const deps = (stations: { name: string; km: number }[] = []): PreviewDeps => ({
  locate: (p) => Promise.resolve(PLACES[p] ?? null),
  stations: () => Promise.resolve(stations),
});

const base = { from: 'Delhi', to: 'Mussoorie', days: 4, travelers: 2 };

describe('tripPreview', () => {
  it('says Mussoorie has no station of its own and prices the train to Dehradun', async () => {
    const p = await tripPreview(
      { ...base, budget: 30_000 },
      deps([{ name: 'Dehradun', km: 25 }]),
    );

    expect(p!.arrival).toMatch(/no airport or station of its own/);
    expect(p!.arrival).toMatch(/Dehradun station is 25 km away/);
    const train = p!.ways.find((w) => w.mode === 'train')!;
    expect(train.detail).toMatch(/Nearest station: Dehradun, 25 km/);
    expect(train.fare!.low).toBeGreaterThan(300);
    expect(train.fare!.high).toBeGreaterThan(train.fare!.low);
    expect(p!.budget!.verdict).toBe('workable');
    expect(p!.emergency.number).toBe('112');
  });

  it('never gives a grand total or itemised stay costs', async () => {
    const p = await tripPreview(
      { ...base, budget: 30_000 },
      deps([{ name: 'Dehradun', km: 25 }]),
    );
    expect(Object.keys(p!)).not.toEqual(expect.arrayContaining(['total']));
    expect(JSON.stringify(p)).not.toMatch(/"(total|stayCost|foodCost)"/);
  });

  it('skips far-off branch-line stations and reads the budget against buses', async () => {
    const p = await tripPreview(
      { ...base, budget: 30_000 },
      deps([{ name: 'Joginder Nagar', km: 45 }]),
    );
    expect(p!.ways.some((w) => w.mode === 'train')).toBe(false);
    const road = p!.ways.find((w) => w.mode === 'road')!;
    expect(road.fare!.low).toBeGreaterThan(0);
    // Travel is counted, never treated as free.
    expect(p!.budget!.perPersonDay).toBeLessThan(30_000 / 8);
  });

  it('calls a budget below the least a trip costs short', async () => {
    const p = await tripPreview(
      { ...base, budget: 4_000 },
      deps([{ name: 'Dehradun', km: 25 }]),
    );
    expect(p!.budget!.verdict).toBe('short');
  });

  it('treats a nearby place as day trips', async () => {
    const p = await tripPreview(
      { ...base, from: 'Dehradun', budget: 5_000 },
      deps(),
    );
    expect(p!.ways.map((w) => w.mode)).toEqual(['local']);
  });

  it('does not read the budget for trips abroad', async () => {
    const p = await tripPreview(
      { ...base, to: 'Bangkok', budget: 80_000 },
      deps(),
    );
    expect(p!.domestic).toBe(false);
    expect(p!.budget).toBeNull();
    expect(p!.budgetNote).toMatch(/abroad/);
    expect(p!.ways.some((w) => w.mode === 'flight')).toBe(true);
  });

  it('returns null when the destination is not found', async () => {
    expect(
      await tripPreview({ ...base, to: 'Nowhereville', budget: null }, deps()),
    ).toBeNull();
  });
});
