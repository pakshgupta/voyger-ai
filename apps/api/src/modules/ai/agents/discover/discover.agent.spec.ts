import { DiscoverAgent } from './discover.agent';

jest.mock('../../providers/geoapify/wikimedia', () => ({
  wikipediaPhoto: jest.fn().mockResolvedValue(null),
}));

const idea = (name: string) => ({
  name,
  country: 'Japan',
  headline: 'Gardens and quiet lanes',
  why: 'Because.',
  bestMonths: 'Apr-May',
  idealDays: 30,
  tags: ['Gardens', 'Food', 'Crafts', 'Extra'],
  dailyBudget: -5,
});

function setup(signals: { trips?: number; memories?: number; dna?: boolean }) {
  const invoke = jest
    .fn()
    .mockResolvedValue({ destinations: [idea('Kanazawa'), idea('Takayama')] });
  const build = jest
    .fn()
    .mockResolvedValue({ systemPrompt: 's', userPrompt: 'u' });
  const memory = {
    getSemanticMemory: jest
      .fn()
      .mockResolvedValue({ travelDNA: signals.dna ? {} : null }),
    getEpisodicMemory: jest.fn().mockResolvedValue({
      memories: Array.from({ length: signals.memories ?? 0 }, () => ({})),
      reflections: [],
    }),
  };
  const trips = {
    findAll: jest.fn().mockResolvedValue(
      Array.from({ length: signals.trips ?? 0 }, () => ({
        title: 'Lisbon',
        startDate: new Date('2026-05-01'),
      })),
    ),
  };

  const quota = {
    consume: jest.fn().mockResolvedValue({ userId: 'u1', counted: true }),
    refund: jest.fn().mockResolvedValue(undefined),
  };

  const agent = new DiscoverAgent(
    { build } as never,
    {
      create: () => ({ structured: () => ({ invoke }) }),
    } as never,
    memory as never,
    trips as never,
    quota as never,
  );

  return { agent, invoke, build, memory, quota };
}

describe('DiscoverAgent AI uses', () => {
  it('charges a use for new ideas, not for cached ones', async () => {
    const { agent, quota } = setup({});

    await agent.discover('u1', 'EUR', { chargeAi: true });
    await agent.discover('u1', 'EUR', { chargeAi: true });

    expect(quota.consume).toHaveBeenCalledTimes(1);
  });

  it('gives the use back when the model fails', async () => {
    const { agent, invoke, quota } = setup({});
    invoke.mockRejectedValueOnce(new Error('model down'));

    await expect(
      agent.discover('u1', 'EUR', { chargeAi: true }),
    ).rejects.toThrow('model down');
    expect(quota.refund).toHaveBeenCalledTimes(1);
  });
});

describe('DiscoverAgent', () => {
  it('says plainly when it knows nothing about the traveler', async () => {
    const { agent, build } = setup({});

    const result = await agent.discover('u1', 'EUR');

    expect(result.personalized).toBe(false);
    expect(result.basis).toEqual({
      trips: 0,
      memories: 0,
      reflections: 0,
      hasTravelDna: false,
    });
    const [[{ userPrompt }]] = build.mock.calls as [[{ userPrompt: string }]];
    expect(userPrompt).toContain('knows nothing about this traveler');
  });

  it('personalizes from real signals and reports them', async () => {
    const { agent, build } = setup({ trips: 2, memories: 3 });

    const result = await agent.discover('u1', 'EUR');

    expect(result.personalized).toBe(true);
    expect(result.basis).toMatchObject({ trips: 2, memories: 3 });
    const [[{ userPrompt }]] = build.mock.calls as [[{ userPrompt: string }]];
    expect(userPrompt).toContain('name the specific signal');
    expect(userPrompt).toContain('- Lisbon (2026-05-01)');
  });

  it('cleans model output: days clamped, three tags, no negative budget', async () => {
    const { agent } = setup({});

    const [first] = (await agent.discover('u1', 'EUR')).destinations;

    expect(first).toMatchObject({ idealDays: 14, dailyBudget: null });
    expect(first.tags).toHaveLength(3);
  });

  it('caches per traveler until their signals change, or they refresh', async () => {
    const { agent, invoke, memory } = setup({ memories: 1 });

    await agent.discover('u1', 'EUR');
    await agent.discover('u1', 'EUR');
    expect(invoke).toHaveBeenCalledTimes(1);

    await agent.discover('u1', 'EUR', { refresh: true });
    expect(invoke).toHaveBeenCalledTimes(2);

    memory.getEpisodicMemory.mockResolvedValue({
      memories: [{}, {}],
      reflections: [],
    });
    await agent.discover('u1', 'EUR');
    expect(invoke).toHaveBeenCalledTimes(3);
  });
});
