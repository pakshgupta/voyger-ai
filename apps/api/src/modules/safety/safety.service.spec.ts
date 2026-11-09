import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { emergencyFor, EMERGENCY_NUMBERS } from './emergency-numbers';
import { guidesFor } from './guides';
import { MEA_MISSION_PAGES } from './mea-missions';
import { SafetyService } from './safety.service';
import type { ItineraryService } from '../tripPlanning/itinerary.service';

jest.mock('../tripPlanning/options/trip-weather', () => ({
  destinationCountry: jest.fn((name: string) =>
    Promise.resolve(name === 'Bangkok' ? 'TH' : 'IN'),
  ),
  placePosition: jest.fn().mockResolvedValue(null),
}));
jest.mock('./help-nearby', () => ({
  helpNearby: jest.fn().mockResolvedValue({
    hospital: [
      {
        name: 'Landour Community Hospital',
        kind: 'hospital',
        km: 2,
        mapUrl: 'x',
      },
    ],
    police: [],
    pharmacy: [],
  }),
}));

describe('emergencyFor', () => {
  it('gives India one number for everything first', () => {
    const india = emergencyFor('IN');
    expect(india.known).toBe(true);
    expect(india.numbers.find((n) => n.primary)?.number).toBe('112');
  });

  it("says so when it doesn't know a country, instead of guessing", () => {
    const unknown = emergencyFor('ZZ');
    expect(unknown.known).toBe(false);
    expect(unknown.notes[0]).toContain(
      "doesn't have checked emergency numbers",
    );
  });

  it('marks exactly one primary number for every country', () => {
    for (const [code, entry] of Object.entries(EMERGENCY_NUMBERS)) {
      expect([code, entry.numbers.filter((n) => n.primary).length]).toEqual([
        code,
        1,
      ]);
      for (const n of entry.numbers) expect(n.number).toMatch(/^\d{2,5}$/);
    }
  });
});

describe('guidesFor', () => {
  it('abroad: passport help and the embassy page for that country', () => {
    const docs = guidesFor('TH', 'Thailand').find((g) => g.id === 'documents')!;
    expect(docs.title).toBe('Passport lost or stolen');
    expect(docs.links?.[0].url).toBe(MEA_MISSION_PAGES.TH);
  });

  it('at home and in Nepal or Bhutan, no passport talk', () => {
    expect(guidesFor('IN').find((g) => g.id === 'documents')?.title).toBe(
      'ID or documents lost',
    );
    expect(guidesFor('NP').find((g) => g.id === 'documents')?.title).toBe(
      'ID or documents lost',
    );
  });
});

describe('SafetyService', () => {
  const owner = new Types.ObjectId().toString();
  const tripId = new Types.ObjectId().toString();

  const itinerary = (destination: string) => ({
    access: 'owner',
    trip: {
      _id: new Types.ObjectId(tripId),
      startDate: new Date('2026-12-12'),
      endDate: new Date('2026-12-15'),
      totalTravelers: 2,
    },
    context: {
      currency: 'INR',
      stay: { name: 'Hotel Deep', reason: '' },
      picks: null,
      options: {
        hotels: {
          status: 'ok',
          items: [
            {
              id: 'h1',
              name: 'Hotel Deep',
              latitude: 30.45,
              longitude: 78.07,
              mapsUrl: '',
              source: 't',
            },
          ],
        },
        travel: {
          status: 'ok',
          chosenId: 't1',
          items: [
            {
              id: 't1',
              title: 'Overnight train to Dehradun',
              legs: [
                { mode: 'train', from: 'Mumbai', to: 'Dehradun', hours: 24 },
              ],
              recommended: true,
              fareHigh: 12000,
            },
          ],
        },
      },
    },
    stays: [
      {
        title: destination,
        days: [
          {
            date: new Date('2026-12-12'),
            title: 'Arrive',
            dayNumber: 1,
            activities: [
              {
                title: 'Check in',
                startTime: new Date('2026-12-12T09:00:00Z'),
                status: 'planned',
                estimatedCost: { amount: 500 },
              },
              {
                title: 'Skipped walk',
                startTime: new Date('2026-12-12T11:00:00Z'),
                status: 'skipped',
              },
            ],
          },
        ],
      },
    ],
  });

  function setup(destination = 'Mussoorie') {
    const shares: Record<string, unknown>[] = [];
    const shareModel = {
      create: jest.fn((doc: Record<string, unknown>) => {
        shares.push({ ...doc, revokedAt: null, isDeleted: false });
        return Promise.resolve(doc);
      }),
      updateMany: jest.fn(() => {
        shares.forEach((s) => (s.revokedAt = new Date()));
        return Promise.resolve();
      }),
      findOne: jest.fn(
        (query: { tokenHash?: string; expiresAt: { $gt: Date } }) => {
          const found = shares.find(
            (s) =>
              (!query.tokenHash || s.tokenHash === query.tokenHash) &&
              s.revokedAt === null &&
              (s.expiresAt as Date) > query.expiresAt.$gt,
          );
          const chain = {
            select: () => chain,
            lean: () => Promise.resolve(found ?? null),
          };
          return chain;
        },
      ),
    };
    const profileModel = {
      findOne: jest.fn(() => {
        const chain = {
          select: () => chain,
          lean: () =>
            Promise.resolve({
              preferredName: 'Paksh',
              emergencyContacts: [
                { name: 'Maa', phone: '+91 98765 43210', relation: 'Mother' },
              ],
            }),
        };
        return chain;
      }),
    };
    const itineraries = {
      get: jest.fn((userId: string) =>
        userId === owner
          ? Promise.resolve(itinerary(destination))
          : Promise.reject(new NotFoundException('Trip not found')),
      ),
    };
    const service = new SafetyService(
      itineraries as unknown as ItineraryService,
      shareModel as never,
      profileModel as never,
    );
    return { service, shares };
  }

  it('gathers numbers, help near the stay, guides and contacts for the owner', async () => {
    const { service } = setup();

    const view = await service.forTrip(owner, tripId);

    expect(view.country).toMatchObject({ code: 'IN', abroad: false });
    expect(view.around).toMatchObject({ label: 'Hotel Deep', latitude: 30.45 });
    expect(view.nearby.hospital[0].name).toBe('Landour Community Hospital');
    expect(view.consular).toEqual([]);
    expect(view.contacts[0]).toMatchObject({ name: 'Maa' });
    expect(view.share.active).toBe(false);
  });

  it('adds the embassy and MADAD abroad', async () => {
    const { service } = setup('Bangkok');

    const view = await service.forTrip(owner, tripId);

    expect(view.consular.map((l) => l.url)).toEqual([
      MEA_MISSION_PAGES.TH,
      'https://madad.gov.in',
    ]);
  });

  it('keeps only a hash of the share token, and shows the plan without prices', async () => {
    const { service, shares } = setup();

    const { token } = await service.createShare(owner, tripId);
    const shared = await service.sharedTrip(token);

    expect(JSON.stringify(shares)).not.toContain(token);
    expect(shared).toMatchObject({
      sharedBy: 'Paksh',
      destination: 'Mussoorie',
      travelers: 2,
      stay: { name: 'Hotel Deep' },
      travel: { title: 'Overnight train to Dehradun' },
    });
    expect(shared.days[0].plans).toEqual([
      { time: '09:00', title: 'Check in' },
    ]);
    expect(JSON.stringify(shared)).not.toMatch(/12000|500|estimatedCost|Maa/);
  });

  it('turns off the old link when a new one is made, and on revoke', async () => {
    const { service } = setup();

    const first = await service.createShare(owner, tripId);
    const second = await service.createShare(owner, tripId);

    await expect(service.sharedTrip(first.token)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.sharedTrip(second.token)).resolves.toBeTruthy();

    await service.revokeShare(owner, tripId);
    await expect(service.sharedTrip(second.token)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses malformed tokens and other people sharing a trip', async () => {
    const { service } = setup();

    await expect(service.sharedTrip('../etc')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.createShare(new Types.ObjectId().toString(), tripId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
