import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Types, type Connection } from 'mongoose';
import * as os from 'node:os';
import { ActivitySchema } from 'src/models/activity/activity.model';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import {
  TravelerRole,
  TravelerStatus,
} from 'src/models/traveler/traveler.enums';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { TripSchema, type Trip } from 'src/models/trip/trip.model';
import { TripPlanContextSchema } from 'src/models/trip/tripPlanContext.model';
import { TodayService } from './today.service';

// No network: a fixed zone and no forecast.
jest.mock('../tripPlanning/options/trip-weather', () => ({
  destinationTimeZone: jest.fn(() => Promise.resolve('Asia/Kolkata')),
  tripWeather: jest.fn(() => Promise.reject(new Error('offline'))),
}));

jest.setTimeout(120_000);

let mongo: MongoMemoryServer;
let connection: Connection;
let service: TodayService;
const reminders = {
  findForTrip: jest.fn(() => Promise.resolve([])),
};
const tripReminders = {
  scheduleForTrip: jest.fn(() => Promise.resolve(0)),
};

const now = new Date('2026-12-13T06:00:00Z');
const asha = new Types.ObjectId();
const ravi = new Types.ObjectId();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  // See group.service.spec: the driver needs `os` handed over under Jest.
  connection = await mongoose
    .createConnection(mongo.getUri(), { runtimeAdapters: { os } } as never)
    .asPromise();
  const model = (name: string, schema: mongoose.Schema) =>
    connection.model(name, schema);

  service = new TodayService(
    model('Trip', TripSchema) as never,
    model('TripStay', TripStaySchema) as never,
    model('TripDay', TripDaySchema) as never,
    model('Activity', ActivitySchema) as never,
    model('TripPlanContext', TripPlanContextSchema) as never,
    model('Traveler', TravelerSchema) as never,
    reminders as never,
    tripReminders as never,
  );
});

afterAll(async () => {
  await connection?.close();
  await mongo?.stop();
});

beforeEach(async () => {
  await connection.dropDatabase();
  jest.clearAllMocks();
});

async function trip(owner: Types.ObjectId, title: string) {
  return connection.model<Trip>('Trip').create({
    ownerUserId: owner,
    title,
    destination: 'Mussoorie',
    primaryPlaceId: new Types.ObjectId(),
    startDate: new Date('2026-12-12'),
    endDate: new Date('2026-12-15'),
  });
}

async function join(tripId: Types.ObjectId, userId: Types.ObjectId) {
  await connection.model('Traveler').create({
    tripId,
    userId,
    preferredName: 'Ravi',
    role: TravelerRole.MEMBER,
    status: TravelerStatus.CONFIRMED,
  });
}

describe('TodayService', () => {
  it("shows a friend's trip you joined, read-only and without its owner's reminders", async () => {
    const hills = await trip(asha, 'Hills with friends');
    await join(hills._id, ravi);

    const view = await service.get(String(ravi), now);

    expect(view).toMatchObject({
      state: 'traveling',
      access: 'member',
      dayNumber: 2,
      reminders: [],
      trip: { title: 'Hills with friends' },
    });
    expect(tripReminders.scheduleForTrip).not.toHaveBeenCalled();
    expect(reminders.findForTrip).not.toHaveBeenCalled();
  });

  it('is still yours to change when you planned it', async () => {
    await trip(asha, 'Hills with friends');

    const view = await service.get(String(asha), now);

    expect(view).toMatchObject({ state: 'traveling', access: 'owner' });
    expect(tripReminders.scheduleForTrip).toHaveBeenCalled();
  });

  it("doesn't show a trip you left, or one you were never on", async () => {
    const hills = await trip(asha, 'Hills with friends');
    await join(hills._id, ravi);
    await connection
      .model('Traveler')
      .updateOne(
        { tripId: hills._id, userId: ravi },
        { status: TravelerStatus.REMOVED },
      );

    expect((await service.get(String(ravi), now)).state).toBe('none');
    expect((await service.get(String(new Types.ObjectId()), now)).state).toBe(
      'none',
    );
  });
});
