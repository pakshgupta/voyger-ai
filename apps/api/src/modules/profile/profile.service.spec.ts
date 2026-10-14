import { Types } from 'mongoose';

import { UpdateProfileSchema } from './profile.schema';
import { milestonesFor, ProfileService } from './profile.service';

const tripA = new Types.ObjectId();
const tripB = new Types.ObjectId();

function setup(data: { profile?: object | null; trips?: number } = {}) {
  const lean = (value: unknown) => ({ lean: () => Promise.resolve(value) });
  const profileModel = {
    findOne: jest.fn(() => lean(data.profile ?? null)),
    updateOne: jest.fn().mockResolvedValue({}),
  };
  const stayModel = {
    find: jest.fn(() => ({
      select: () =>
        lean([
          { title: 'Lisbon', tripId: tripA },
          { title: 'lisbon', tripId: tripB },
          { title: 'Kyoto', tripId: tripB },
        ]),
    })),
  };
  const trips = [
    { _id: tripA, totalDays: 4, endDate: new Date('2020-01-04') },
    { _id: tripB, totalDays: 5, endDate: new Date('2099-01-05') },
  ].slice(0, data.trips ?? 2);

  const service = new ProfileService(
    profileModel as never,
    stayModel as never,
    {
      findById: jest.fn().mockResolvedValue({
        email: 'a@example.com',
        createdAt: new Date('2026-01-02'),
      }),
    } as never,
    { findAll: jest.fn().mockResolvedValue(trips) } as never,
    { findAll: jest.fn().mockResolvedValue([{}]) } as never,
    { findByUser: jest.fn().mockResolvedValue([]) } as never,
    { findByUserId: jest.fn().mockRejectedValue(new Error('none')) } as never,
  );

  return { service, profileModel };
}

describe('ProfileService', () => {
  it('computes every number from the traveler’s own data', async () => {
    const { service } = setup();

    const view = await service.get(new Types.ObjectId().toString());

    expect(view).toMatchObject({
      email: 'a@example.com',
      preferredName: null,
      memberSince: '2026-01-02T00:00:00.000Z',
      stats: {
        trips: 2,
        pastTrips: 1,
        upcomingTrips: 1,
        daysPlanned: 9,
        places: 2,
        memories: 1,
        reflections: 0,
        hasTravelDna: false,
      },
    });
    // "Lisbon" and "lisbon" are one place, visited on two trips.
    expect(view.places[0]).toEqual({ name: 'Lisbon', trips: 2 });
  });

  it('a brand-new traveler has earned nothing yet', () => {
    const earned = milestonesFor({
      trips: 0,
      memories: 0,
      reflections: 0,
      hasTravelDna: false,
      places: 0,
      daysPlanned: 0,
    }).filter((m) => m.earned);

    expect(earned).toEqual([]);
  });

  it('caps progress at the target', () => {
    const [, , , , threePlaces] = milestonesFor({
      trips: 5,
      memories: 0,
      reflections: 0,
      hasTravelDna: false,
      places: 5,
      daysPlanned: 0,
    });

    expect(threePlaces).toMatchObject({
      earned: true,
      progress: { current: 3, target: 3 },
    });
  });

  it('updates only the fields sent, and creates the profile if missing', async () => {
    const { service, profileModel } = setup();
    const userId = new Types.ObjectId().toString();

    await service.update(
      userId,
      UpdateProfileSchema.parse({ preferredName: '  Paksh ', currency: 'eur' }),
    );

    expect(profileModel.updateOne).toHaveBeenCalledWith(
      { userId: new Types.ObjectId(userId) },
      expect.objectContaining({
        $set: { preferredName: 'Paksh', currency: 'EUR' },
      }),
      expect.objectContaining({ upsert: true }),
    );
  });
});

describe('UpdateProfileSchema', () => {
  it('treats a blank field as clearing it, and rejects bad currencies', () => {
    expect(UpdateProfileSchema.parse({ homeCity: '   ' })).toEqual({
      homeCity: null,
    });
    expect(() => UpdateProfileSchema.parse({ currency: 'EURO' })).toThrow();
  });
});
