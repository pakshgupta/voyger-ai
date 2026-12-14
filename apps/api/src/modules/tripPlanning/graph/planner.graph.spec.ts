import { MemorySaver } from '@langchain/langgraph';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import type { PlannerAgent } from 'src/modules/ai/agents/planner/planner.agent';
import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type { TripOptionsService } from '../options/trip-options.service';
import type { TripOptions } from '../options/trip-options.types';
import type { TripPlanningService } from '../tripPlanning.service';
import { InMemoryPlannerRunStore } from './planner-run.store';
import { PlannerGraphService, type PlanRunView } from './plannerGraph.service';
import {
  StartPlanRunSchema,
  type StartPlanRunInput,
} from './plannerGraph.schema';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A valid day: three activities at ascending clock times. */
const day = (n: number) => ({
  day: n,
  title: `Day ${n}`,
  summary: 's',
  activities: ['09:00', '12:30', '19:00'].map((time, i) => ({
    time,
    title: `Place ${n}.${i}`,
    description: 'd',
    estimatedCost: null,
    venueId: null as string | null,
  })),
});

/** The test trip spans 3 days (10-12 March), so 3 is a complete plan. */
const makePlan = (days = 3, overrides: Partial<PlannerResponse> = {}) => ({
  tripTitle: 'Rome',
  destination: 'Rome',
  summary: 's',
  stay: null as PlannerResponse['stay'],
  itinerary: Array.from({ length: days }, (_, i) => day(i + 1)),
  estimatedBudget: null,
  travelTips: [],
  packingHighlights: [],
  ...overrides,
});

const makeInput = (): StartPlanRunInput =>
  StartPlanRunSchema.parse({
    request: {
      destination: 'Rome',
      startDate: '2027-03-10',
      endDate: '2027-03-12',
    },
    primaryPlaceId: new Types.ObjectId().toString(),
    googlePlaceId: 'place-1',
  });

const EMPTY: TripOptions = {
  hotels: { status: 'empty', items: [] },
  restaurants: { status: 'empty', items: [] },
  places: { status: 'empty', items: [] },
  flights: { status: 'needs_origin', items: [] },
  weather: { status: 'empty', items: [] },
};

type Script = Array<PlannerResponse | Error>;

/**
 * One service is one API instance. Two services over the same checkpointer
 * and run store are two instances (or one before and after a restart).
 */
function setup(
  script: Script,
  checkpointer = new MemorySaver(),
  runs = new InMemoryPlannerRunStore(),
) {
  const queue = [...script];
  const execute = jest.fn(() => {
    const next = queue.shift();

    if (!next) return Promise.reject(new Error('planner script exhausted'));

    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  });
  const review = jest.fn().mockResolvedValue({ tripId: 'trip-1' });
  const options = {
    gather: jest.fn().mockResolvedValue(EMPTY),
    toGrounding: jest.fn().mockReturnValue({
      restaurants: [{ name: 'Trattoria' }],
      places: [],
      hotels: [],
    }),
  };
  const service = new PlannerGraphService(
    { execute } as unknown as PlannerAgent,
    { review } as unknown as TripPlanningService,
    options as unknown as TripOptionsService,
    checkpointer,
    runs,
  );

  return { service, execute, review, options, runs };
}

const runId = (view: PlanRunView) => view.runId;

/** Polls like the client does until the run leaves "drafting". */
async function settle(
  service: PlannerGraphService,
  userId: string,
  runId: string,
): Promise<PlanRunView> {
  for (let i = 0; i < 400; i++) {
    const view = await service.get(userId, runId);

    if (view.status !== 'drafting') return view;

    await sleep(5);
  }

  throw new Error('run never settled');
}

async function begin(service: PlannerGraphService, userId = 'u1') {
  const { runId } = await service.start(userId, makeInput());

  return settle(service, userId, runId);
}

describe('planner graph', () => {
  it('starts in the background and answers immediately', async () => {
    let finish!: (plan: PlannerResponse) => void;
    const { service, execute } = setup([]);
    execute.mockImplementationOnce(
      () => new Promise<PlannerResponse>((resolve) => (finish = resolve)),
    );

    const started = await service.start('u1', makeInput());

    expect(started).toMatchObject({
      status: 'drafting',
      stage: 'finding_options',
      plan: null,
    });

    // Still working: the planner has not answered yet.
    await sleep(20);
    expect(await service.get('u1', started.runId)).toMatchObject({
      status: 'drafting',
      stage: 'drafting',
    });

    finish(makePlan());
    expect(await settle(service, 'u1', started.runId)).toMatchObject({
      status: 'awaiting_approval',
      stage: 'review',
    });
  });

  it('gathers options once and builds the plan from them', async () => {
    const { service, execute, options } = setup([makePlan()]);

    const view = await begin(service);

    expect(options.gather).toHaveBeenCalledTimes(1);
    expect(options.gather).toHaveBeenCalledWith(
      expect.objectContaining({ destination: 'Rome', travelers: 1 }),
    );
    const calls = execute.mock.calls as unknown[][];
    expect(calls[0][3]).toEqual({
      restaurants: [{ name: 'Trattoria' }],
      places: [],
      hotels: [],
    });
    expect(view.options).toEqual(EMPTY);
  });

  it("names the trip with the traveler's own name when given", async () => {
    const { service } = setup([makePlan()]);
    const input = makeInput();
    input.request.tripName = 'Spring in Rome';

    const { runId } = await service.start('u1', input);
    const view = await settle(service, 'u1', runId);

    expect(view.plan).toMatchObject({ tripTitle: 'Spring in Rome' });
  });

  describe('after a restart, or on another instance', () => {
    // Two services over one checkpoint store: the second is the API after
    // a restart, or a second instance. This one has no run record either,
    // like a run started before the run store existed.
    it('keeps a run that waits for the traveler, and takes the answer', async () => {
      const store = new MemorySaver();
      const before = setup([makePlan()], store);
      before.options.gather.mockResolvedValue({
        ...EMPTY,
        hotels: {
          status: 'ok',
          items: [{ id: 'h1', name: 'Hotel A', mapsUrl: '', source: 't' }],
        },
      });
      const { runId } = await begin(before.service);

      const after = setup([makePlan()], store);
      expect((await after.service.get('u1', runId)).status).toBe(
        'awaiting_stay',
      );

      await after.service.answerStay('u1', runId, {
        proceed: true,
        hotelId: null,
      });
      expect(await settle(after.service, 'u1', runId)).toMatchObject({
        status: 'awaiting_approval',
      });
    });

    /** Instance A starts a run and is stuck drafting it (the model hangs). */
    async function stuckOnA() {
      const checkpoints = new MemorySaver();
      const a = setup([], checkpoints);
      a.execute.mockImplementationOnce(() => new Promise(() => undefined));
      const { runId } = await a.service.start('u1', makeInput());
      await sleep(30);

      const b = setup([makePlan()], checkpoints, a.runs);
      return { a, b, runId, checkpoints };
    }

    it('does not start a run again while another instance works on it', async () => {
      const { a, b, runId } = await stuckOnA();

      expect((await b.service.get('u1', runId)).status).toBe('drafting');
      await sleep(30);
      expect((await b.service.get('u1', runId)).status).toBe('drafting');

      expect(a.execute).toHaveBeenCalledTimes(1);
      expect(b.execute).not.toHaveBeenCalled();
      a.service.onModuleDestroy();
    });

    it('refuses an answer on another instance while the run is working', async () => {
      const { a, b, runId } = await stuckOnA();

      await expect(
        b.service.decide('u1', runId, { approved: false }),
      ).rejects.toBeInstanceOf(ConflictException);
      a.service.onModuleDestroy();
    });

    it('picks up a run whose instance died mid-draft, on one instance only', async () => {
      const { a, b, runId, checkpoints } = await stuckOnA();
      const c = setup([makePlan()], checkpoints, a.runs);

      // A dies: it stops renewing, and its lease runs out.
      a.service.onModuleDestroy();
      a.runs.expireLeases();

      // B and C both poll at once; only one may resume the run.
      const [fromB, fromC] = await Promise.all([
        b.service.get('u1', runId),
        c.service.get('u1', runId),
      ]);
      expect(fromB.status).toBe('drafting');
      expect(fromC.status).toBe('drafting');

      expect(await settle(b.service, 'u1', runId)).toMatchObject({
        status: 'awaiting_approval',
      });
      expect(b.execute.mock.calls.length + c.execute.mock.calls.length).toBe(1);
    });
  });

  describe('venues checked against the live lists', () => {
    const listed: TripOptions = {
      ...EMPTY,
      restaurants: {
        status: 'ok',
        items: ['Da Enzo', 'Roscioli', 'Ai Marmi', 'Armando', 'Pierluigi'].map(
          (name, i) => ({ id: `fsq-${i}`, name, mapsUrl: '', source: 'f' }),
        ),
      },
    };

    /** Day 1 dinner at `where`; every other meal-free activity is fine. */
    const withDinner = (where: string, venueId: string | null) => {
      const plan = makePlan();
      plan.itinerary[0].activities[2] = {
        time: '19:00',
        title: `Dinner at ${where}`,
        description: 'd',
        estimatedCost: null,
        venueId,
      };
      return plan;
    };

    it('redrafts a meal at an unlisted restaurant, then saves the listed one', async () => {
      const { service, execute, options } = setup([
        withDinner('Osteria Inventata', 'r9'),
        withDinner('Roscioli', 'r2'),
      ]);
      options.gather.mockResolvedValue(listed);

      const view = await begin(service);

      expect(execute).toHaveBeenCalledTimes(2);
      const revision = (execute.mock.calls[1] as unknown[])[2] as {
        feedback: string[];
      };
      expect(revision.feedback.join(' ')).toContain('Osteria Inventata');
      expect(view.status).toBe('awaiting_approval');
      const plan = view.plan as PlannerResponse;
      // Stored as the listed venue's own id, not the model's short id.
      expect(plan.itinerary[0].activities[2].venueId).toBe('fsq-1');
      expect(view.grounding).toMatchObject({ verified: 1, unlistedMeals: 0 });
    });

    it('keeps it, unverified, on the last draft instead of failing', async () => {
      const { service, execute, options } = setup([
        withDinner('Osteria Inventata', null),
        withDinner('Osteria Inventata', null),
        withDinner('Osteria Inventata', 'r42'),
      ]);
      options.gather.mockResolvedValue(listed);

      const view = await begin(service);

      expect(execute).toHaveBeenCalledTimes(3);
      expect(view.status).toBe('awaiting_approval');
      const plan = view.plan as PlannerResponse;
      // The made-up id is dropped: shown as not verified.
      expect(plan.itinerary[0].activities[2].venueId).toBeNull();
      expect(view.grounding).toMatchObject({ invalidIds: 1, unlistedMeals: 1 });
    });

    it('re-checks the venue ids of a plan the traveler edited', async () => {
      const { service, review, options } = setup([
        withDinner('Roscioli', 'r2'),
      ]);
      options.gather.mockResolvedValue(listed);
      const { runId } = await begin(service);

      const edited = withDinner('My Aunt', 'fsq-1');
      await service.decide('u1', runId, { approved: true, plan: edited });

      const saved = (review.mock.calls[0] as unknown[])[1] as {
        plan: PlannerResponse;
      };
      expect(saved.plan.itinerary[0].activities[2].venueId).toBeNull();
    });
  });

  describe('continue planning', () => {
    it("lists the traveler's unfinished runs, and only theirs", async () => {
      const { service } = setup([makePlan()]);
      const { runId } = await begin(service);

      expect(await service.listActive('u1')).toEqual([
        expect.objectContaining({
          runId,
          destination: 'Rome',
          startDate: '2027-03-10',
          currency: 'INR',
          request: expect.objectContaining({ destination: 'Rome' }) as unknown,
          running: false,
        }),
      ]);
      expect(await service.listActive('u2')).toEqual([]);
    });

    it('forgets a run once it is saved', async () => {
      const { service } = setup([makePlan()]);
      const { runId } = await begin(service);

      await service.decide('u1', runId, { approved: true });

      expect(await service.listActive('u1')).toEqual([]);
    });

    it('discards a run the traveler no longer wants', async () => {
      const { service } = setup([makePlan()]);
      const { runId } = await begin(service);

      await service.cancel('u1', runId);

      expect(await service.listActive('u1')).toEqual([]);
      await expect(service.get('u1', runId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.cancel('u2', runId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('guided steps', () => {
    const travel = (
      id: string,
      mode: 'flight' | 'train',
      fareHigh: number,
      recommended: boolean,
    ) => ({
      id,
      mode,
      title: mode === 'flight' ? 'Fly' : 'Train',
      legs: [],
      hoursOneWay: 3,
      fareLow: fareHigh,
      fareHigh,
      why: '',
      caveats: [],
      recommended,
    });

    const hotels: TripOptions['hotels'] = {
      status: 'ok',
      items: [
        {
          id: 'h1',
          name: 'Hotel Dear',
          nightlyPrice: 450,
          mapsUrl: '',
          source: 't',
        },
        {
          id: 'h2',
          name: 'Hotel Dearer',
          nightlyPrice: 900,
          mapsUrl: '',
          source: 't',
        },
      ],
    };

    /**
     * 2 nights at 450 = 900 of a 1000 budget. Flying (800) makes it 1,700,
     * which can't work; the train (50) makes it 950, which does.
     */
    const trip = (): TripOptions => ({
      ...EMPTY,
      hotels,
      travel: {
        status: 'ok',
        chosenId: 'flight',
        items: [
          travel('train', 'train', 50, false),
          travel('flight', 'flight', 800, true),
        ],
      },
    });

    const beginWithBudget = async (
      service: PlannerGraphService,
      budget: number,
    ) => {
      const input = makeInput();
      input.request.budget = budget;
      const { runId } = await service.start('u1', input);
      return settle(service, 'u1', runId);
    };

    const groundedWith = () => ({
      restaurants: [],
      places: [],
      hotels: [{ name: 'Hotel Dear' }, { name: 'Hotel Dearer' }],
    });

    it('asks how to get there first, showing which ways fit the budget', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());

      const view = await beginWithBudget(service, 1000);

      expect(view.status).toBe('awaiting_travel');
      expect(
        view.travelStep?.choices.map((c) => [c.option.id, c.minimum, c.fits]),
      ).toEqual([
        ['train', 950, true],
        ['flight', 1700, false],
      ]);
      // The traveler's own way doesn't fit, so the suggestion is one that does.
      expect(view.travelStep).toMatchObject({
        suggestedId: 'train',
        impossible: false,
      });
      expect(execute).not.toHaveBeenCalled();
    });

    it('refuses a way there that is over budget, or not on the list', async () => {
      const { service, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      const { runId } = await beginWithBudget(service, 1000);

      await expect(
        service.answerTravel('u1', runId, {
          proceed: true,
          travelId: 'flight',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.answerTravel('u1', runId, { proceed: true, travelId: 'boat' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('then asks where to stay, with what each leaves for the days', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      const { runId } = await beginWithBudget(service, 1000);

      await service.answerTravel('u1', runId, {
        proceed: true,
        travelId: 'train',
      });
      const view = await settle(service, 'u1', runId);

      expect(view.status).toBe('awaiting_stay');
      expect(view.travelId).toBe('train');
      expect(view.stayStep).toMatchObject({
        afterTravel: 950,
        nights: 2,
        travel: { id: 'train', fareHigh: 50 },
        suggestedId: 'h1',
      });
      expect(
        view.stayStep?.choices.map((c) => [
          c.id,
          c.stay,
          c.leftForDays,
          c.fits,
        ]),
      ).toEqual([
        ['h1', 900, 50, true],
        ['h2', 1800, -850, false],
      ]);
      expect(execute).not.toHaveBeenCalled();
    });

    it('drafts around the chosen stay only, and refuses one over budget', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      options.toGrounding.mockReturnValue(groundedWith());
      const { runId } = await beginWithBudget(service, 1000);
      await service.answerTravel('u1', runId, {
        proceed: true,
        travelId: 'train',
      });
      await settle(service, 'u1', runId);

      await expect(
        service.answerStay('u1', runId, { proceed: true, hotelId: 'h2' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await service.answerStay('u1', runId, { proceed: true, hotelId: 'h1' });
      const view = await settle(service, 'u1', runId);

      expect(view).toMatchObject({ status: 'awaiting_approval', stayId: 'h1' });
      const grounding = (execute.mock.calls[0] as unknown[])[3] as {
        hotels: { name: string }[];
      };
      expect(grounding.hotels).toEqual([{ name: 'Hotel Dear' }]);
      expect(options.toGrounding).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ travelId: 'train' }),
      );
    });

    it('never loses a run that a quick step is resuming (poll right away)', async () => {
      const { service, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      const { runId } = await beginWithBudget(service, 1000);

      await service.answerTravel('u1', runId, {
        proceed: true,
        travelId: 'train',
      });
      const seen = new Set<string>();
      for (let i = 0; i < 50; i++) {
        seen.add((await service.get('u1', runId)).status);
      }

      expect(
        [...seen].every((s) => ['drafting', 'awaiting_stay'].includes(s)),
      ).toBe(true);
      expect(seen.has('awaiting_stay')).toBe(true);
    });

    it('lets Voyager choose the stay', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      options.toGrounding.mockReturnValue(groundedWith());
      const { runId } = await beginWithBudget(service, 1000);
      await service.answerTravel('u1', runId, {
        proceed: true,
        travelId: 'train',
      });
      await settle(service, 'u1', runId);

      await service.answerStay('u1', runId, { proceed: true, hotelId: null });

      expect(await settle(service, 'u1', runId)).toMatchObject({
        status: 'awaiting_approval',
        stayId: null,
      });
      const grounding = (execute.mock.calls[0] as unknown[])[3] as {
        hotels: unknown[];
      };
      expect(grounding.hotels).toHaveLength(2);
    });

    it('ends the run, unplanned, to change details at any step', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());
      const { runId } = await beginWithBudget(service, 1000);

      const view = await service.answerTravel('u1', runId, { proceed: false });

      expect(view.status).toBe('rejected');
      expect(execute).not.toHaveBeenCalled();
    });

    it('says when no way there fits at all', async () => {
      const { service, options } = setup([makePlan()]);
      options.gather.mockResolvedValue(trip());

      const view = await beginWithBudget(service, 900);

      expect(view.travelStep).toMatchObject({ impossible: true });
      expect(view.travelStep?.suggestedId).toBeUndefined();
    });

    it('still stops at the budget gate when there are no ways there to choose', async () => {
      const { service, execute, options } = setup([makePlan()]);
      options.gather.mockResolvedValue({ ...EMPTY, hotels });

      const view = await beginWithBudget(service, 500);

      expect(view.status).toBe('awaiting_budget');
      expect(view.feasibility).toMatchObject({ fits: false, minimum: 900 });
      await expect(
        service.answerBudget('u1', runId(view), { proceed: true }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(
        (await service.answerBudget('u1', runId(view), { proceed: false }))
          .status,
      ).toBe('rejected');
      expect(execute).not.toHaveBeenCalled();
    });

    it('fails with the reasons when every draft stays over budget', async () => {
      const pricey = makePlan(3, {
        itinerary: [1, 2, 3].map((n) => ({
          ...day(n),
          activities: day(n).activities.map((a) => ({
            ...a,
            estimatedCost: 1000,
            venueId: null,
          })),
        })),
      });
      const { service, options } = setup([pricey, pricey, pricey]);
      options.gather.mockResolvedValue(trip());
      const { runId } = await beginWithBudget(service, 5000);
      await service.answerTravel('u1', runId, {
        proceed: true,
        travelId: 'train',
      });
      await settle(service, 'u1', runId);
      await service.answerStay('u1', runId, { proceed: true, hotelId: null });

      const view = await settle(service, 'u1', runId);

      expect(view.status).toBe('failed');
      expect(view.issues.join(' ')).toContain('over the budget');
    });
  });

  it('pauses for approval and persists nothing before a decision', async () => {
    const { service, review } = setup([makePlan()]);

    const view = await begin(service);

    expect(view).toMatchObject({ status: 'awaiting_approval', generations: 1 });
    expect(review).not.toHaveBeenCalled();
  });

  it('persists the approved plan once, then releases the run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await begin(service);

    const done = await service.decide('u1', runId, { approved: true });

    expect(done).toMatchObject({
      status: 'saved',
      result: { tripId: 'trip-1' },
    });
    expect(review).toHaveBeenCalledTimes(1);
    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(review).toHaveBeenCalledTimes(1);
  });

  it('regenerates with the validation issues as feedback', async () => {
    const { service, execute } = setup([makePlan(5), makePlan(3)]);

    const view = await begin(service);

    expect(view).toMatchObject({ status: 'awaiting_approval', generations: 2 });
    const revision = (execute.mock.calls[1] as unknown[])[2] as {
      feedback: string[];
      previousPlan: PlannerResponse;
    };
    expect(revision.feedback[0]).toContain('5 days but the trip spans 3');
    expect(revision.previousPlan.itinerary).toHaveLength(5);
  });

  it('rejects a plan that is missing days, not just one with too many', async () => {
    const { service, execute } = setup([makePlan(2), makePlan(3)]);

    await begin(service);

    const revision = (execute.mock.calls[1] as unknown[])[2] as {
      feedback: string[];
    };
    expect(revision.feedback[0]).toContain('2 days but the trip spans 3');
  });

  it('asks again when times are not clock times or days are thin', async () => {
    const vague = makePlan(3);
    vague.itinerary[0].activities[0].time = 'Afternoon';
    vague.itinerary[1].activities = vague.itinerary[1].activities.slice(0, 1);
    const { service, execute } = setup([vague, makePlan(3)]);

    await begin(service);

    const feedback = (
      (execute.mock.calls[1] as unknown[])[2] as { feedback: string[] }
    ).feedback.join(' | ');
    expect(feedback).toContain('Day 1 has times that are not HH:mm');
    expect(feedback).toContain('Day 2 has only 1 activities');
  });

  it('fails after the generation budget instead of looping', async () => {
    const { service, execute, review } = setup([
      makePlan(5),
      makePlan(5),
      makePlan(5),
      makePlan(3),
    ]);

    const view = await begin(service);

    expect(view.status).toBe('failed');
    expect(view.issues.length).toBeGreaterThan(0);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(review).not.toHaveBeenCalled();
  });

  it('revises in the background on rejection with feedback', async () => {
    const { service, execute, options } = setup([
      makePlan(3),
      makePlan(3, { tripTitle: 'Rome v2' }),
    ]);
    const { runId } = await begin(service);

    const during = await service.decide('u1', runId, {
      approved: false,
      feedback: 'More food please',
    });
    expect(during.status).toBe('drafting');

    const revised = await settle(service, 'u1', runId);

    expect(revised).toMatchObject({
      status: 'awaiting_approval',
      generations: 2,
    });
    expect(revised.plan).toMatchObject({ tripTitle: 'Rome v2' });
    expect((execute.mock.calls[1] as unknown[])[2]).toMatchObject({
      feedback: ['More food please'],
    });
    // Options are not fetched again for a revision.
    expect(options.gather).toHaveBeenCalledTimes(1);
  });

  it('rebuilds around the traveler picks, even without written feedback', async () => {
    const { service, execute, options } = setup([
      makePlan(3),
      makePlan(3, { tripTitle: 'Rome, your way' }),
    ]);
    options.gather.mockResolvedValue({
      ...EMPTY,
      hotels: {
        status: 'ok',
        items: [{ id: 'h1', name: 'Hotel Artemide', mapsUrl: '', source: 't' }],
      },
    });
    const { runId } = await service.start('u1', makeInput());
    // Step 2: let Voyager choose; the traveler picks a hotel at review instead.
    expect((await settle(service, 'u1', runId)).status).toBe('awaiting_stay');
    await service.answerStay('u1', runId, { proceed: true, hotelId: null });
    await settle(service, 'u1', runId);

    await service.decide('u1', runId, {
      approved: false,
      picks: { hotelId: 'h1', restaurantIds: [], placeIds: [] },
    });
    const revised = await settle(service, 'u1', runId);

    expect(revised.plan).toMatchObject({ tripTitle: 'Rome, your way' });
    expect(revised.picks).toMatchObject({ hotelId: 'h1' });
    const revision = (execute.mock.calls[1] as unknown[])[2] as {
      feedback: string[];
    };
    expect(revision.feedback[0]).toContain('"Hotel Artemide"');
  });

  it('keeps the previous draft when a revision fails', async () => {
    const { service, review } = setup([
      makePlan(3),
      new ServiceUnavailableException('AI service is temporarily unavailable.'),
    ]);
    const { runId } = await begin(service);

    await service.decide('u1', runId, { approved: false, feedback: 'again' });
    const afterFailure = await settle(service, 'u1', runId);

    expect(afterFailure).toMatchObject({
      status: 'awaiting_approval',
      error: { statusCode: 503 },
    });
    expect(afterFailure.plan).toBeTruthy();

    // The first draft can still be saved.
    const saved = await service.decide('u1', runId, { approved: true });
    expect(saved.status).toBe('saved');
    expect(review).toHaveBeenCalledTimes(1);
  });

  it('reports a failed first draft as an error and releases the run', async () => {
    const { service } = setup([
      new ServiceUnavailableException('AI service is temporarily unavailable.'),
    ]);

    const view = await begin(service);

    expect(view).toMatchObject({
      status: 'error',
      error: {
        statusCode: 503,
        message: expect.stringContaining('AI service') as string,
      },
    });
    await expect(service.get('u1', view.runId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('never exposes unexpected error text', async () => {
    const { service } = setup([new Error('sk-secret-key leaked in message')]);

    const view = await begin(service);

    expect(view.status).toBe('error');
    expect(JSON.stringify(view.error)).not.toContain('sk-secret');
  });

  it('ends as rejected when declined without feedback', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await begin(service);

    const done = await service.decide('u1', runId, { approved: false });

    expect(done.status).toBe('rejected');
    expect(review).not.toHaveBeenCalled();
  });

  it('stops revising once the generation budget is spent', async () => {
    const { service, execute } = setup([makePlan(), makePlan(), makePlan()]);
    let view = await begin(service);

    for (let i = 0; i < 2; i++) {
      await service.decide('u1', view.runId, {
        approved: false,
        feedback: 'again',
      });
      view = await settle(service, 'u1', view.runId);
    }
    const last = await service.decide('u1', view.runId, {
      approved: false,
      feedback: 'again',
    });
    const final =
      last.status === 'drafting'
        ? await settle(service, 'u1', view.runId)
        : last;

    expect(execute).toHaveBeenCalledTimes(3);
    expect(final.status).toBe('rejected');
  });

  it('persists user edits only after validating them', async () => {
    const { service, review } = setup([makePlan(3)]);
    const { runId } = await begin(service);

    await expect(
      service.decide('u1', runId, { approved: true, plan: makePlan(9) }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(review).not.toHaveBeenCalled();

    await service.decide('u1', runId, {
      approved: true,
      plan: makePlan(3, { tripTitle: 'My edit' }),
    });

    expect(review).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        plan: expect.objectContaining({ tripTitle: 'My edit' }) as unknown,
      }),
      // The run's options and picks are kept with the saved trip.
      { options: EMPTY, picks: null },
    );
  });

  it('does not let another user see or decide a run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await begin(service);

    await expect(service.get('u2', runId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.decide('u2', runId, { approved: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(review).not.toHaveBeenCalled();
  });

  it('releases the run and rethrows when saving fails', async () => {
    const { service, review } = setup([makePlan()]);
    review.mockRejectedValueOnce(new Error('db down'));
    const { runId } = await begin(service);

    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toThrow('db down');
    await expect(service.get('u1', runId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses concurrent decisions on the same run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await begin(service);
    let release!: () => void;
    review.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({}))),
    );

    const first = service.decide('u1', runId, { approved: true });
    await sleep(20);
    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toBeInstanceOf(ConflictException);

    release();
    await first;
    expect(review).toHaveBeenCalledTimes(1);
  });
});
