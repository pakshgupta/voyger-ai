import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Types, type Model } from 'mongoose';
import {
  ExpenseCategory,
  ExpenseSource,
} from 'src/models/expense/expense.enums';
import type { Expense } from 'src/models/expense/expense.model';
import type { UserProfile } from 'src/models/profile/userProfile.model';
import {
  TravelerRole,
  TravelerStatus,
} from 'src/models/traveler/traveler.enums';
import type { Traveler } from 'src/models/traveler/traveler.model';
import type { Trip } from 'src/models/trip/trip.model';
import type { TripPlanContext } from 'src/models/trip/tripPlanContext.model';
import type { TripInvite } from 'src/models/tripInvite/tripInvite.model';
import type { TripPoll } from 'src/models/tripPoll/tripPoll.model';
import type { User } from '../user/user.model';
import type {
  AddExpenseInput,
  AddSettlementInput,
  CreatePollInput,
} from './group.schema';
import { balancesOf, settleUp, upiPayLink } from './settle';

type Id = Types.ObjectId;
type Plain<T> = T & { _id: Id };

export type GroupRole = 'owner' | 'member';

export interface GroupMember {
  id: string;
  name: string;
  role: GroupRole;
  you: boolean;
  /** Only so others can pay them back. */
  upiId: string | null;
}

export interface GroupAccess {
  trip: Plain<Trip>;
  role: GroupRole;
  /** The viewer's own Traveler record. */
  travelerId: Id;
}

/** Invite links stop working this long after the trip ends. */
const INVITE_GRACE_MS = 2 * 24 * 60 * 60 * 1000;
const MAX_MEMBERS = 20;

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');
const isId = (id: string) => Types.ObjectId.isValid(id);
const oid = (id: string) => new Types.ObjectId(id);
const ACTIVE = { status: TravelerStatus.CONFIRMED, isDeleted: false };

/**
 * Trips planned together: members who join by invite link, shared expenses
 * with who-owes-whom, and quick polls. The owner keeps sole control of the
 * plan itself; members can see it, spend, settle up and vote.
 */
@Injectable()
export class GroupService {
  constructor(
    @InjectModel('Trip') private readonly tripModel: Model<Trip>,
    @InjectModel('Traveler') private readonly travelerModel: Model<Traveler>,
    @InjectModel('Expense') private readonly expenseModel: Model<Expense>,
    @InjectModel('TripInvite') private readonly inviteModel: Model<TripInvite>,
    @InjectModel('TripPoll') private readonly pollModel: Model<TripPoll>,
    @InjectModel('UserProfile')
    private readonly profileModel: Model<UserProfile>,
    @InjectModel('User') private readonly userModel: Model<User>,
    @InjectModel('TripPlanContext')
    private readonly contextModel: Model<TripPlanContext>,
  ) {}

  // ------------------------------------------------------------- access

  /**
   * The viewer's place on a trip, or a 404 for anyone else (so trip ids
   * can't be probed). The owner's Traveler record is created on first use.
   */
  async access(userId: string, tripId: string): Promise<GroupAccess> {
    if (!isId(tripId) || !isId(userId)) {
      throw new NotFoundException('Trip not found');
    }

    const trip = await this.tripModel
      .findOne({ _id: tripId, isDeleted: false })
      .lean<Plain<Trip>>();
    if (!trip) throw new NotFoundException('Trip not found');

    if (String(trip.ownerUserId) === userId) {
      const owner = await this.ownerTraveler(trip);
      return { trip, role: 'owner', travelerId: owner._id };
    }

    const member = await this.travelerModel
      .findOne({ tripId: trip._id, userId: oid(userId), ...ACTIVE })
      .select('_id')
      .lean<{ _id: Id }>();
    if (!member) throw new NotFoundException('Trip not found');

    return { trip, role: 'member', travelerId: member._id };
  }

  private async ownerTraveler(trip: Plain<Trip>): Promise<{ _id: Id }> {
    const found = await this.travelerModel
      .findOne({ tripId: trip._id, userId: trip.ownerUserId, isDeleted: false })
      .select('_id')
      .lean<{ _id: Id }>();
    if (found) return found;

    const created = await this.travelerModel.create({
      tripId: trip._id,
      userId: trip.ownerUserId,
      preferredName: await this.nameOf(String(trip.ownerUserId)),
      role: TravelerRole.OWNER,
      status: TravelerStatus.CONFIRMED,
    });
    return { _id: created._id };
  }

  /** Profile name, else the part of the email before the @. */
  private async nameOf(userId: string): Promise<string> {
    const profile = await this.profileModel
      .findOne({ userId: oid(userId) })
      .select('preferredName')
      .lean<{ preferredName?: string | null }>();
    if (profile?.preferredName) return profile.preferredName;

    const user = await this.userModel
      .findById(userId)
      .select('email')
      .lean<{ email?: string }>();
    return user?.email?.split('@')[0] ?? 'Traveller';
  }

  // ------------------------------------------------------------ members

  async members(userId: string, tripId: string) {
    const { trip, role, travelerId } = await this.access(userId, tripId);
    const people = await this.travelerModel
      .find({ tripId: trip._id, ...ACTIVE })
      .sort({ createdAt: 1 })
      .lean<Plain<Traveler>[]>();
    const upi = await this.upiIds(people);
    const invite =
      role === 'owner' ? await this.liveInvite(String(trip._id)) : null;

    return {
      trip: {
        id: String(trip._id),
        title: trip.title,
        destination: trip.destination ?? null,
        startDate: trip.startDate,
        endDate: trip.endDate,
      },
      role,
      you: String(travelerId),
      members: people.map((p): GroupMember => ({
        id: String(p._id),
        name: p.preferredName,
        role: p.role === TravelerRole.OWNER ? 'owner' : 'member',
        you: p._id.equals(travelerId),
        upiId: p.userId ? (upi.get(String(p.userId)) ?? null) : null,
      })),
      ...(role === 'owner' && {
        invite: invite
          ? { active: true, expiresAt: invite.expiresAt.toISOString() }
          : { active: false, expiresAt: null },
      }),
    };
  }

  private async upiIds(people: Plain<Traveler>[]) {
    const userIds = people.flatMap((p) => (p.userId ? [p.userId] : []));
    const profiles = await this.profileModel
      .find({ userId: { $in: userIds } })
      .select('userId upiId')
      .lean<{ userId: Id; upiId?: string | null }[]>();
    return new Map(
      profiles.flatMap((p) => (p.upiId ? [[String(p.userId), p.upiId]] : [])),
    );
  }

  /** Owners remove anyone else; members can only leave. */
  async removeMember(userId: string, tripId: string, travelerId: string) {
    const { trip, role, travelerId: self } = await this.access(userId, tripId);
    if (!isId(travelerId)) throw new NotFoundException('Member not found');

    const target = await this.travelerModel
      .findOne({ _id: travelerId, tripId: trip._id, ...ACTIVE })
      .lean<Plain<Traveler>>();
    if (!target) throw new NotFoundException('Member not found');
    if (target.role === TravelerRole.OWNER) {
      throw new BadRequestException("The trip's owner can't be removed.");
    }
    if (role !== 'owner' && !target._id.equals(self)) {
      throw new ForbiddenException('Only the owner can remove someone else.');
    }

    await this.travelerModel.updateOne(
      { _id: target._id },
      { $set: { status: TravelerStatus.REMOVED } },
    );
  }

  // ------------------------------------------------------------ invites

  /** A new invite link (the token is returned once); the old one stops. */
  async createInvite(userId: string, tripId: string) {
    const { trip, role } = await this.access(userId, tripId);
    if (role !== 'owner') {
      throw new ForbiddenException('Only the owner can invite people.');
    }

    await this.revokeInvite(userId, tripId);
    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(
      new Date(trip.endDate).getTime() + INVITE_GRACE_MS,
    );
    await this.inviteModel.create({
      tripId: trip._id,
      ownerUserId: trip.ownerUserId,
      tokenHash: hash(token),
      expiresAt,
    });

    return { token, expiresAt: expiresAt.toISOString() };
  }

  async revokeInvite(userId: string, tripId: string) {
    const { trip, role } = await this.access(userId, tripId);
    if (role !== 'owner') {
      throw new ForbiddenException('Only the owner can manage invites.');
    }
    await this.inviteModel.updateMany(
      { tripId: trip._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  private liveInvite(tripId: string) {
    return this.inviteModel
      .findOne({
        tripId: oid(tripId),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
        isDeleted: false,
      })
      .select('expiresAt')
      .lean<{ expiresAt: Date }>();
  }

  private async inviteFor(token: string) {
    const invite = /^[A-Za-z0-9_-]{20,64}$/.test(token)
      ? await this.inviteModel
          .findOne({
            tokenHash: hash(token),
            revokedAt: null,
            expiresAt: { $gt: new Date() },
            isDeleted: false,
          })
          .lean<Plain<TripInvite>>()
      : null;
    if (!invite) {
      throw new NotFoundException('This invite has expired or was turned off.');
    }

    const trip = await this.tripModel
      .findOne({ _id: invite.tripId, isDeleted: false })
      .lean<Plain<Trip>>();
    if (!trip) {
      throw new NotFoundException('This invite has expired or was turned off.');
    }
    return trip;
  }

  /** What someone sees before joining: enough to recognise the trip. */
  async previewInvite(userId: string, token: string) {
    const trip = await this.inviteFor(token);
    const members = await this.travelerModel.countDocuments({
      tripId: trip._id,
      ...ACTIVE,
    });
    const already =
      String(trip.ownerUserId) === userId ||
      Boolean(
        await this.travelerModel.exists({
          tripId: trip._id,
          userId: oid(userId),
          ...ACTIVE,
        }),
      );

    return {
      tripId: String(trip._id),
      title: trip.title,
      destination: trip.destination ?? null,
      startDate: trip.startDate,
      endDate: trip.endDate,
      invitedBy: await this.nameOf(String(trip.ownerUserId)),
      // The owner may not have a Traveler record yet.
      members: Math.max(1, members),
      alreadyIn: already,
    };
  }

  async acceptInvite(userId: string, token: string) {
    const trip = await this.inviteFor(token);
    const tripId = String(trip._id);
    if (String(trip.ownerUserId) === userId) return { tripId };

    await this.ownerTraveler(trip);
    const existing = await this.travelerModel
      .findOne({ tripId: trip._id, userId: oid(userId), isDeleted: false })
      .lean<Plain<Traveler>>();
    if (existing?.status === TravelerStatus.CONFIRMED) return { tripId };

    const count = await this.travelerModel.countDocuments({
      tripId: trip._id,
      ...ACTIVE,
    });
    if (count >= MAX_MEMBERS) {
      throw new BadRequestException('This trip is full.');
    }

    if (existing) {
      // Rejoining after leaving.
      await this.travelerModel.updateOne(
        { _id: existing._id },
        { $set: { status: TravelerStatus.CONFIRMED } },
      );
    } else {
      await this.travelerModel.create({
        tripId: trip._id,
        userId: oid(userId),
        preferredName: await this.nameOf(userId),
        role: TravelerRole.MEMBER,
        status: TravelerStatus.CONFIRMED,
      });
    }
    return { tripId };
  }

  // ----------------------------------------------------------- expenses

  /** Everything spent together, each person's balance, and how to settle. */
  async expenses(userId: string, tripId: string) {
    const { trip, travelerId } = await this.access(userId, tripId);
    const { members } = await this.members(userId, tripId);
    const currency = await this.currencyOf(trip._id);
    const entries = await this.expenseModel
      .find({ tripId: trip._id, isDeleted: false })
      .sort({ expenseDate: -1, createdAt: -1 })
      .lean<Plain<Expense>[]>();

    const ids = members.map((m) => m.id);
    const ledger = entries.map((e) => ({
      paidBy: String(e.travelerId),
      amount: e.amount.amount,
      splitBetween: (e.splitTravelerIds ?? []).map(String),
      settledTo: e.settledToTravelerId ? String(e.settledToTravelerId) : null,
    }));
    const balances = balancesOf(ids, ledger);
    const byId = new Map(members.map((m) => [m.id, m]));
    const transfers = settleUp(balances).map((t) => {
      const payee = byId.get(t.to);
      return {
        ...t,
        // A tap-to-pay link when the payee has saved a UPI ID.
        ...(payee?.upiId &&
          currency === 'INR' && {
            upiLink: upiPayLink({
              upiId: payee.upiId,
              name: payee.name,
              amount: t.amount,
              note: `${trip.title}`.slice(0, 50),
            }),
          }),
      };
    });

    return {
      currency,
      you: String(travelerId),
      total: entries
        .filter((e) => !e.settledToTravelerId)
        .reduce((sum, e) => sum + e.amount.amount, 0),
      expenses: entries.map((e) => ({
        id: String(e._id),
        title: e.title,
        amount: e.amount.amount,
        category: e.category,
        date: e.expenseDate,
        paidBy: String(e.travelerId),
        splitBetween: (e.splitTravelerIds ?? []).map(String),
        settledTo: e.settledToTravelerId ? String(e.settledToTravelerId) : null,
        mine: e.createdByUserId ? String(e.createdByUserId) === userId : false,
      })),
      balances,
      settleUp: transfers,
    };
  }

  private async currencyOf(tripId: Id): Promise<string> {
    const context = await this.contextModel
      .findOne({ tripId, isDeleted: false })
      .select('currency')
      .lean<{ currency?: string }>();
    return context?.currency ?? 'INR';
  }

  private async memberIds(tripId: Id): Promise<Set<string>> {
    const people = await this.travelerModel
      .find({ tripId, ...ACTIVE })
      .select('_id')
      .lean<{ _id: Id }[]>();
    return new Set(people.map((p) => String(p._id)));
  }

  async addExpense(userId: string, tripId: string, input: AddExpenseInput) {
    const { trip } = await this.access(userId, tripId);
    const members = await this.memberIds(trip._id);
    const split = input.splitBetween?.length
      ? input.splitBetween
      : [...members];
    if (![input.paidBy, ...split].every((id) => members.has(id))) {
      throw new BadRequestException(
        'Everyone in an expense must be on the trip.',
      );
    }

    await this.expenseModel.create({
      tripId: trip._id,
      travelerId: oid(input.paidBy),
      splitTravelerIds: [...new Set(split)].map(oid),
      title: input.title,
      category: input.category ?? ExpenseCategory.OTHER,
      amount: {
        amount: input.amount,
        currency: await this.currencyOf(trip._id),
      },
      source: ExpenseSource.USER,
      expenseDate: input.date ? new Date(input.date) : new Date(),
      createdByUserId: oid(userId),
    });
    return this.expenses(userId, tripId);
  }

  async addSettlement(
    userId: string,
    tripId: string,
    input: AddSettlementInput,
  ) {
    const { trip } = await this.access(userId, tripId);
    const members = await this.memberIds(trip._id);
    if (
      input.from === input.to ||
      !members.has(input.from) ||
      !members.has(input.to)
    ) {
      throw new BadRequestException('Pick two people on the trip.');
    }

    await this.expenseModel.create({
      tripId: trip._id,
      travelerId: oid(input.from),
      settledToTravelerId: oid(input.to),
      title: 'Settled up',
      category: ExpenseCategory.OTHER,
      amount: {
        amount: input.amount,
        currency: await this.currencyOf(trip._id),
      },
      source: ExpenseSource.USER,
      expenseDate: new Date(),
      createdByUserId: oid(userId),
    });
    return this.expenses(userId, tripId);
  }

  /** Whoever wrote it down, or the owner, can delete it. */
  async deleteExpense(userId: string, tripId: string, expenseId: string) {
    const { trip, role } = await this.access(userId, tripId);
    if (!isId(expenseId)) throw new NotFoundException('Expense not found');

    const expense = await this.expenseModel
      .findOne({ _id: expenseId, tripId: trip._id, isDeleted: false })
      .lean<Plain<Expense>>();
    if (!expense) throw new NotFoundException('Expense not found');
    if (role !== 'owner' && String(expense.createdByUserId) !== userId) {
      throw new ForbiddenException(
        'Only who added it, or the owner, can delete it.',
      );
    }

    await this.expenseModel.updateOne(
      { _id: expense._id },
      { $set: { isDeleted: true } },
    );
    return this.expenses(userId, tripId);
  }

  // -------------------------------------------------------------- polls

  async polls(userId: string, tripId: string) {
    const { trip, travelerId } = await this.access(userId, tripId);
    const polls = await this.pollModel
      .find({ tripId: trip._id, isDeleted: false })
      .sort({ createdAt: -1 })
      .lean<Plain<TripPoll>[]>();

    return polls.map((poll) => ({
      id: String(poll._id),
      question: poll.question,
      closed: Boolean(poll.closedAt),
      createdByYou: poll.createdByTravelerId.equals(travelerId),
      yourVote:
        poll.votes.find((v) => v.travelerId.equals(travelerId))?.optionId ??
        null,
      options: poll.options.map((o) => ({
        id: o.id,
        label: o.label,
        voters: poll.votes
          .filter((v) => v.optionId === o.id)
          .map((v) => String(v.travelerId)),
      })),
    }));
  }

  async createPoll(userId: string, tripId: string, input: CreatePollInput) {
    const { trip, travelerId } = await this.access(userId, tripId);
    await this.pollModel.create({
      tripId: trip._id,
      createdByTravelerId: travelerId,
      question: input.question,
      options: input.options.map((label) => ({ id: randomUUID(), label })),
    });
    return this.polls(userId, tripId);
  }

  /** One vote each; voting again changes it. */
  async vote(userId: string, tripId: string, pollId: string, optionId: string) {
    const { trip, travelerId } = await this.access(userId, tripId);
    const poll = await this.findPoll(trip._id, pollId);
    if (poll.closedAt) throw new BadRequestException('This poll is closed.');
    if (!poll.options.some((o) => o.id === optionId)) {
      throw new BadRequestException('That option is not in this poll.');
    }

    await this.pollModel.updateOne(
      { _id: poll._id },
      { $pull: { votes: { travelerId } } },
    );
    await this.pollModel.updateOne(
      { _id: poll._id },
      { $push: { votes: { travelerId, optionId } } },
    );
    return this.polls(userId, tripId);
  }

  async closePoll(userId: string, tripId: string, pollId: string) {
    const { trip, role, travelerId } = await this.access(userId, tripId);
    const poll = await this.findPoll(trip._id, pollId);
    if (role !== 'owner' && !poll.createdByTravelerId.equals(travelerId)) {
      throw new ForbiddenException(
        'Only who asked, or the owner, can close it.',
      );
    }

    await this.pollModel.updateOne(
      { _id: poll._id },
      { $set: { closedAt: new Date() } },
    );
    return this.polls(userId, tripId);
  }

  private async findPoll(tripId: Id, pollId: string) {
    const poll = isId(pollId)
      ? await this.pollModel
          .findOne({ _id: pollId, tripId, isDeleted: false })
          .lean<Plain<TripPoll>>()
      : null;
    if (!poll) throw new NotFoundException('Poll not found');
    return poll;
  }
}
