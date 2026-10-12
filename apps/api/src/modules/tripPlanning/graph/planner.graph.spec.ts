import { MemorySaver } from '@langchain/langgraph';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import type { PlannerAgent } from 'src/modules/ai/agents/planner/planner.agent';
import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type { TripPlanningService } from '../tripPlanning.service';
import { PlannerGraphService } from './plannerGraph.service';
import {
  StartPlanRunSchema,
  type StartPlanRunInput,
} from './plannerGraph.schema';

const day = (n: number, activities = 1) => ({
  day: n,
  title: `Day ${n}`,
  summary: 's',
  activities: Array.from({ length: activities }, (_, i) => ({
    time: '10:00',
    title: `Thing ${i}`,
    description: 'd',
  })),
});

const makePlan = (days = 2, overrides: Partial<PlannerResponse> = {}) => ({
  tripTitle: 'Rome',
  destination: 'Rome',
  summary: 's',
  itinerary: Array.from({ length: days }, (_, i) => day(i + 1)),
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

function setup(plans: PlannerResponse[]) {
  const queue = [...plans];
  const execute = jest.fn(() => {
    const next = queue.shift();

    return next
      ? Promise.resolve(next)
      : Promise.reject(new Error('planner script exhausted'));
  });
  const review = jest.fn().mockResolvedValue({ tripId: 'trip-1' });
  const service = new PlannerGraphService(
    { execute } as unknown as PlannerAgent,
    { review } as unknown as TripPlanningService,
    new MemorySaver(),
  );

  return { service, execute, review };
}

describe('planner graph', () => {
  it('pauses for approval and persists nothing before a decision', async () => {
    const { service, review } = setup([makePlan()]);

    const run = await service.start('u1', makeInput());

    expect(run).toMatchObject({ status: 'awaiting_approval', generations: 1 });
    expect(run.plan).toMatchObject({ tripTitle: 'Rome' });
    expect(review).not.toHaveBeenCalled();
  });

  it('persists the approved plan once, then releases the run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await service.start('u1', makeInput());

    const done = await service.decide('u1', runId, { approved: true });

    expect(done).toMatchObject({
      status: 'saved',
      result: { tripId: 'trip-1' },
    });
    expect(review).toHaveBeenCalledTimes(1);
    expect(review).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ googlePlaceId: 'place-1' }),
    );
    // Run is gone, so a repeated approval cannot save twice.
    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(review).toHaveBeenCalledTimes(1);
  });

  it('regenerates with the validation issues as feedback', async () => {
    const { service, execute } = setup([makePlan(5), makePlan(2)]);

    const run = await service.start('u1', makeInput());

    expect(run).toMatchObject({ status: 'awaiting_approval', generations: 2 });
    expect(execute).toHaveBeenCalledTimes(2);
    const revision = (execute.mock.calls[1] as unknown[])[2] as {
      feedback: string[];
      previousPlan: PlannerResponse;
    };
    expect(revision.feedback[0]).toContain('5 days');
    expect(revision.previousPlan.itinerary).toHaveLength(5);
  });

  it('fails after the generation budget instead of looping', async () => {
    const { service, execute, review } = setup([
      makePlan(5),
      makePlan(5),
      makePlan(5),
      makePlan(2),
    ]);

    const run = await service.start('u1', makeInput());

    expect(run.status).toBe('failed');
    expect(run.issues.length).toBeGreaterThan(0);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(review).not.toHaveBeenCalled();
  });

  it('revises on rejection with feedback, then asks again', async () => {
    const { service, execute } = setup([
      makePlan(2),
      makePlan(3, { tripTitle: 'Rome v2' }),
    ]);
    const { runId } = await service.start('u1', makeInput());

    const revised = await service.decide('u1', runId, {
      approved: false,
      feedback: 'More food please',
    });

    expect(revised).toMatchObject({
      status: 'awaiting_approval',
      generations: 2,
    });
    expect(revised.plan).toMatchObject({ tripTitle: 'Rome v2' });
    expect((execute.mock.calls[1] as unknown[])[2]).toMatchObject({
      feedback: ['More food please'],
    });
  });

  it('ends as rejected when declined without feedback', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await service.start('u1', makeInput());

    const done = await service.decide('u1', runId, { approved: false });

    expect(done.status).toBe('rejected');
    expect(review).not.toHaveBeenCalled();
  });

  it('stops revising once the generation budget is spent', async () => {
    const { service, execute } = setup([makePlan(), makePlan(), makePlan()]);
    let run = await service.start('u1', makeInput());

    for (let i = 0; i < 2; i++) {
      run = await service.decide('u1', run.runId, {
        approved: false,
        feedback: 'again',
      });
    }
    const last = await service.decide('u1', run.runId, {
      approved: false,
      feedback: 'again',
    });

    expect(execute).toHaveBeenCalledTimes(3);
    expect(last.status).toBe('rejected');
  });

  it('persists user edits only after validating them', async () => {
    const { service, review } = setup([makePlan(2)]);
    const { runId } = await service.start('u1', makeInput());

    await expect(
      service.decide('u1', runId, { approved: true, plan: makePlan(9) }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(review).not.toHaveBeenCalled();

    const edited = makePlan(1, { tripTitle: 'My edit' });
    await service.decide('u1', runId, { approved: true, plan: edited });

    expect(review).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        plan: expect.objectContaining({ tripTitle: 'My edit' }) as unknown,
      }),
    );
  });

  it('does not let another user see or decide a run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await service.start('u1', makeInput());

    await expect(service.get('u2', runId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.decide('u2', runId, { approved: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(review).not.toHaveBeenCalled();
  });

  it('rejects a decision for a run that already finished', async () => {
    const { service } = setup([makePlan()]);
    const { runId } = await service.start('u1', makeInput());
    await service.decide('u1', runId, { approved: false });

    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('releases the run and rethrows when saving fails', async () => {
    const { service, review } = setup([makePlan()]);
    review.mockRejectedValueOnce(new Error('db down'));
    const { runId } = await service.start('u1', makeInput());

    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toThrow('db down');
    await expect(service.get('u1', runId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses concurrent decisions on the same run', async () => {
    const { service, review } = setup([makePlan()]);
    const { runId } = await service.start('u1', makeInput());
    let release!: () => void;
    review.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({}))),
    );

    const first = service.decide('u1', runId, { approved: true });
    await new Promise((r) => setImmediate(r));
    await expect(
      service.decide('u1', runId, { approved: true }),
    ).rejects.toBeInstanceOf(ConflictException);

    release();
    await first;
    expect(review).toHaveBeenCalledTimes(1);
  });
});
