import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type {
  EmergencyContactRecord,
  UserProfile,
} from 'src/models/profile/userProfile.model';
import type { TripStay } from 'src/models/stay/tripStay.model';

import { MemoryService } from '../memory/memory.service';
import { ReflectionService } from '../reflection/reflection.service';
import { TravelDNAService } from '../travelDNA/travelDNA.service';
import { TripService } from '../trip/trip.service';
import { UserService } from '../user/user.service';
import type {
  Milestone,
  ProfileView,
  UpdateProfileInput,
} from './profile.schema';

const DAY_MS = 24 * 60 * 60 * 1000;

interface Signals {
  trips: number;
  memories: number;
  reflections: number;
  hasTravelDna: boolean;
  places: number;
  daysPlanned: number;
}

/** Milestones earned from real activity only; nothing is pre-unlocked. */
export function milestonesFor(signals: Signals): Milestone[] {
  const step = (
    id: string,
    title: string,
    description: string,
    current: number,
    target: number,
  ): Milestone => ({
    id,
    title,
    description,
    earned: current >= target,
    progress: { current: Math.min(current, target), target },
  });

  return [
    step('first-trip', 'First trip', 'Save your first plan.', signals.trips, 1),
    step(
      'first-memory',
      'First memory',
      'Keep a moment from your travels.',
      signals.memories,
      1,
    ),
    step(
      'reflective',
      'Looking back',
      'Reflect on a trip you took.',
      signals.reflections,
      1,
    ),
    step(
      'travel-dna',
      'Travel DNA',
      'Let Voyager learn how you travel.',
      signals.hasTravelDna ? 1 : 0,
      1,
    ),
    step(
      'three-places',
      'Three places',
      'Plan trips to three destinations.',
      signals.places,
      3,
    ),
    step(
      'week-planned',
      'A week of plans',
      'Plan seven days of travel.',
      signals.daysPlanned,
      7,
    ),
  ];
}

/** A traveler's profile, with every number computed from their own data. */
@Injectable()
export class ProfileService {
  constructor(
    @InjectModel('UserProfile')
    private readonly profileModel: Model<UserProfile>,
    @InjectModel('TripStay') private readonly stayModel: Model<TripStay>,
    private readonly users: UserService,
    private readonly trips: TripService,
    private readonly memories: MemoryService,
    private readonly reflections: ReflectionService,
    private readonly travelDna: TravelDNAService,
  ) {}

  async get(userId: string): Promise<ProfileView> {
    const [user, profile, trips, memories, reflections, dna] =
      await Promise.all([
        this.users.findById(userId),
        this.profileModel
          .findOne({ userId: new Types.ObjectId(userId), isDeleted: false })
          .lean(),
        this.trips.findAll(userId),
        this.memories.findAll(userId),
        this.reflections.findByUser(userId),
        this.travelDna.findByUserId(userId).catch(() => null),
      ]);

    if (!user) throw new NotFoundException('User not found.');

    const stays = trips.length
      ? await this.stayModel
          .find({
            tripId: { $in: trips.map((trip) => trip._id) },
            isDeleted: false,
          })
          .select('title tripId')
          .lean()
      : [];

    // One count per trip, keyed case-insensitively ("lisbon" = "Lisbon").
    const byPlace = new Map<string, { name: string; trips: Set<string> }>();
    for (const stay of stays) {
      const name = stay.title.trim();
      const entry = byPlace.get(name.toLowerCase()) ?? {
        name,
        trips: new Set<string>(),
      };
      entry.trips.add(String(stay.tripId));
      byPlace.set(name.toLowerCase(), entry);
    }
    const places = [...byPlace.values()]
      .map((p) => ({ name: p.name, trips: p.trips.size }))
      .sort((a, b) => b.trips - a.trips || a.name.localeCompare(b.name));

    const today = Date.now() - DAY_MS;
    const daysPlanned = trips.reduce(
      (sum, trip) => sum + (trip.totalDays ?? 0),
      0,
    );
    const stats = {
      trips: trips.length,
      upcomingTrips: trips.filter((t) => new Date(t.endDate).getTime() >= today)
        .length,
      pastTrips: trips.filter((t) => new Date(t.endDate).getTime() < today)
        .length,
      daysPlanned,
      places: places.length,
      memories: memories.length,
      reflections: reflections.length,
      hasTravelDna: Boolean(dna),
    };

    return {
      email: user.email,
      preferredName: profile?.preferredName ?? null,
      bio: profile?.bio ?? null,
      homeCity: profile?.homeCity ?? null,
      currency: profile?.currency ?? null,
      upiId: profile?.upiId ?? null,
      emergencyContacts: (
        (profile?.emergencyContacts ?? []) as EmergencyContactRecord[]
      ).map((c) => ({
        name: c.name,
        phone: c.phone,
        relation: c.relation ?? null,
      })),
      memberSince: new Date(
        (user as { createdAt?: Date }).createdAt ?? Date.now(),
      ).toISOString(),
      stats,
      places: places.slice(0, 24),
      milestones: milestonesFor({ ...stats }),
    };
  }

  async update(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<ProfileView> {
    // Only fields the client sent are written; `null` clears one.
    const changes = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    );

    await this.profileModel.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $set: changes, $setOnInsert: { userId: new Types.ObjectId(userId) } },
      { upsert: true, runValidators: true },
    );

    return this.get(userId);
  }
}
