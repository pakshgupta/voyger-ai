import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Types, type Connection } from 'mongoose';
import * as os from 'node:os';
import { ExpenseSchema } from 'src/models/expense/expense.model';
import { UserProfileSchema } from 'src/models/profile/userProfile.model';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { TripSchema, type Trip } from 'src/models/trip/trip.model';
import { TripPlanContextSchema } from 'src/models/trip/tripPlanContext.model';
import { TripInviteSchema } from 'src/models/tripInvite/tripInvite.model';
import { TripPollSchema } from 'src/models/tripPoll/tripPoll.model';
import { UserSchema } from '../user/user.model';
import { GroupService } from './group.service';

/**
 * Against a real (in-memory) MongoDB, so membership filters, the one-vote
 * rule and soft deletes are tested as they really run.
 */
jest.setTimeout(120_000);

let mongo: MongoMemoryServer;
let connection: Connection;
let service: GroupService;

const owner = new Types.ObjectId().toString();
const friend = new Types.ObjectId().toString();
const stranger = new Types.ObjectId().toString();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  // Under Jest the driver can't find `os` itself and sends a handshake the
  // server rejects (NODE-7832), so hand it over.
  connection = await mongoose
    .createConnection(mongo.getUri(), { runtimeAdapters: { os } } as never)
    .asPromise();
  const model = (name: string, schema: mongoose.Schema) =>
    connection.model(name, schema);

  service = new GroupService(
    model('Trip', TripSchema) as never,
    model('Traveler', TravelerSchema) as never,
    model('Expense', ExpenseSchema) as never,
    model('TripInvite', TripInviteSchema) as never,
    model('TripPoll', TripPollSchema) as never,
    model('UserProfile', UserProfileSchema) as never,
    model('User', UserSchema) as never,
    model('TripPlanContext', TripPlanContextSchema) as never,
  );

  await connection.model('UserProfile').create([
    { userId: owner, preferredName: 'Asha', upiId: 'asha@okicici' },
    { userId: friend, preferredName: 'Ravi' },
  ]);
});

afterAll(async () => {
  await connection?.close();
  await mongo?.stop();
});

async function newTrip(): Promise<string> {
  const trip = await connection.model<Trip>('Trip').create({
    ownerUserId: new Types.ObjectId(owner),
    title: 'Hills with friends',
    destination: 'Mussoorie',
    primaryPlaceId: new Types.ObjectId(),
    startDate: new Date('2026-12-12'),
    endDate: new Date(Date.now() + 30 * 86_400_000),
  });
  return String(trip._id);
}

async function tripWithFriend() {
  const tripId = await newTrip();
  const { token } = await service.createInvite(owner, tripId);
  await service.acceptInvite(friend, token);
  const { members } = await service.members(owner, tripId);
  const id = (name: string) => members.find((m) => m.name === name)!.id;
  return { tripId, token, asha: id('Asha'), ravi: id('Ravi') };
}

describe('GroupService', () => {
  it('lets a friend join with the invite link, and nobody else see the trip', async () => {
    const tripId = await newTrip();
    const { token } = await service.createInvite(owner, tripId);

    const preview = await service.previewInvite(friend, token);
    expect(preview).toMatchObject({
      title: 'Hills with friends',
      invitedBy: 'Asha',
      alreadyIn: false,
    });

    await service.acceptInvite(friend, token);
    // Joining twice is harmless.
    await service.acceptInvite(friend, token);

    const view = await service.members(friend, tripId);
    expect(view.role).toBe('member');
    expect(view.members.map((m) => [m.name, m.role, m.you])).toEqual([
      ['Asha', 'owner', false],
      ['Ravi', 'member', true],
    ]);
    // Members don't see the invite link's state.
    expect('invite' in view).toBe(false);

    await expect(service.members(stranger, tripId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('turns off the old invite when a new one is made', async () => {
    const tripId = await newTrip();
    const first = await service.createInvite(owner, tripId);
    await service.createInvite(owner, tripId);

    await expect(
      service.acceptInvite(friend, first.token),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('only the owner invites; members can leave, not remove others', async () => {
    const { tripId, asha, ravi } = await tripWithFriend();

    await expect(service.createInvite(friend, tripId)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.removeMember(friend, tripId, asha),
    ).rejects.toBeInstanceOf(BadRequestException);

    await service.removeMember(friend, tripId, ravi);
    await expect(service.members(friend, tripId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('splits expenses and says who pays whom, with a UPI link', async () => {
    const { tripId, asha, ravi } = await tripWithFriend();

    // Asha pays the stay for both; Ravi pays dinner for both.
    await service.addExpense(owner, tripId, {
      title: 'Hostel, 3 nights',
      amount: 6000,
      paidBy: asha,
    });
    const after = await service.addExpense(friend, tripId, {
      title: 'Dinner on Mall Road',
      amount: 1000,
      paidBy: ravi,
      splitBetween: [asha, ravi],
    });

    expect(after.total).toBe(7000);
    expect(after.settleUp).toEqual([
      {
        from: ravi,
        to: asha,
        amount: 2500,
        upiLink: expect.stringContaining('pa=asha%40okicici') as unknown,
      },
    ]);

    const settled = await service.addSettlement(friend, tripId, {
      from: ravi,
      to: asha,
      amount: 2500,
    });
    expect(settled.settleUp).toEqual([]);
    // Paying back isn't spending.
    expect(settled.total).toBe(7000);
  });

  it('refuses expenses for people not on the trip', async () => {
    const { tripId, asha } = await tripWithFriend();

    await expect(
      service.addExpense(owner, tripId, {
        title: 'Taxi',
        amount: 500,
        paidBy: asha,
        splitBetween: [new Types.ObjectId().toString()],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lets only who added it, or the owner, delete an expense', async () => {
    const { tripId, asha } = await tripWithFriend();
    const { expenses } = await service.addExpense(owner, tripId, {
      title: 'Cab',
      amount: 900,
      paidBy: asha,
    });

    await expect(
      service.deleteExpense(friend, tripId, expenses[0].id),
    ).rejects.toBeInstanceOf(ForbiddenException);
    const left = await service.deleteExpense(owner, tripId, expenses[0].id);
    expect(left.expenses).toEqual([]);
  });

  it('runs a poll: one vote each, changeable until closed', async () => {
    const { tripId, asha, ravi } = await tripWithFriend();
    const [poll] = await service.createPoll(friend, tripId, {
      question: 'Day trip?',
      options: ['Kempty Falls', 'Dhanaulti'],
    });
    const [kempty, dhanaulti] = poll.options.map((o) => o.id);

    await service.vote(owner, tripId, poll.id, kempty);
    await service.vote(friend, tripId, poll.id, kempty);
    const [changed] = await service.vote(friend, tripId, poll.id, dhanaulti);

    expect(changed.options.map((o) => o.voters)).toEqual([[asha], [ravi]]);
    expect(changed.yourVote).toBe(dhanaulti);

    await service.closePoll(owner, tripId, poll.id);
    await expect(
      service.vote(friend, tripId, poll.id, kempty),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
