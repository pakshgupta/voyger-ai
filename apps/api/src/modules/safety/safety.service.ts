import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { Types, type Model } from 'mongoose';
import { ActivityStatus } from 'src/models/activity/activity.enums';
import type {
  EmergencyContactRecord,
  UserProfile,
} from 'src/models/profile/userProfile.model';
import type { TripShare } from 'src/models/tripShare/tripShare.model';
import { ItineraryService } from '../tripPlanning/itinerary.service';
import type {
  HotelOption,
  TripOptions,
} from '../tripPlanning/options/trip-options.types';
import {
  destinationCountry,
  placePosition,
} from '../tripPlanning/options/trip-weather';
import { emergencyFor, type EmergencyNumber } from './emergency-numbers';
import {
  guidesFor,
  missionLink,
  OFFICIAL_LINKS,
  type Guide,
  type HelpLink,
} from './guides';
import { helpNearby, type HelpKind, type HelpPlace } from './help-nearby';

/** Share links stop working this long after the trip ends. */
const SHARE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** "HH:mm" from a wall-clock time stored in the UTC fields. */
const clock = (date: Date | string) => {
  const d = new Date(date);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

const isoDay = (date: Date | string) =>
  new Date(date).toISOString().slice(0, 10);

type Itinerary = Awaited<ReturnType<ItineraryService['get']>>;

export interface SafetyView {
  destination: string;
  country: { code: string | null; name: string | null; abroad: boolean };
  emergency: { known: boolean; numbers: EmergencyNumber[]; notes: string[] };
  /** Where "nearby" is measured from. */
  around: { label: string; latitude: number; longitude: number } | null;
  nearby: Record<HelpKind, HelpPlace[]>;
  /** For Indians abroad: their embassy, MADAD and passport services. */
  consular: HelpLink[];
  guides: Guide[];
  contacts: { name: string; phone: string; relation: string | null }[];
  share: { active: boolean; expiresAt: string | null };
  /** Only the trip's owner can make a family link; friends who joined can't. */
  canShare: boolean;
}

export interface SharedTripView {
  sharedBy: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  stay: { name: string; mapUrl: string | null } | null;
  travel: { title: string; legs: string[] } | null;
  days: {
    date: string;
    title: string;
    plans: { time: string; title: string }[];
  }[];
  emergency: { country: string | null; numbers: EmergencyNumber[] };
  consular: HelpLink | null;
  expiresAt: string;
}

/**
 * Help for a trip: emergency numbers, help nearby, what to do if something
 * goes wrong, and a private link for family to follow the trip.
 */
@Injectable()
export class SafetyService {
  constructor(
    private readonly itineraries: ItineraryService,
    @InjectModel('TripShare') private readonly shareModel: Model<TripShare>,
    @InjectModel('UserProfile')
    private readonly profileModel: Model<UserProfile>,
  ) {}

  async forTrip(userId: string, tripId: string): Promise<SafetyView> {
    // 404 for anyone but the owner and friends who joined.
    const itinerary = await this.itineraries.get(userId, tripId);
    const canShare = itinerary.access === 'owner';
    const destination = destinationOf(itinerary);
    const code = destination
      ? await destinationCountry(destination).catch(() => null)
      : null;
    const emergency = emergencyFor(code);
    const abroad = code !== null && code !== 'IN';
    const stay = stayOf(itinerary);
    const centre =
      !stay?.position && destination
        ? await placePosition(destination).catch(() => null)
        : null;
    const around = stay?.position
      ? { label: stay.name, ...stay.position }
      : centre
        ? { label: `the centre of ${destination}`, ...centre }
        : null;

    const [nearby, profile, share] = await Promise.all([
      around
        ? helpNearby(around)
        : Promise.resolve({ hospital: [], police: [], pharmacy: [] }),
      this.profileModel
        .findOne({ userId: new Types.ObjectId(userId) })
        .select('emergencyContacts')
        .lean<Pick<UserProfile, 'emergencyContacts'>>(),
      canShare ? this.liveShare(tripId) : Promise.resolve(null),
    ]);

    return {
      destination,
      country: { code, name: emergency.country, abroad },
      emergency: {
        known: emergency.known,
        numbers: emergency.numbers,
        notes: emergency.notes,
      },
      around,
      nearby,
      consular: abroad
        ? [missionLink(code, emergency.country), OFFICIAL_LINKS.madad]
        : [],
      guides: guidesFor(code, emergency.country),
      contacts: (
        (profile?.emergencyContacts ?? []) as EmergencyContactRecord[]
      ).map((c) => ({
        name: c.name,
        phone: c.phone,
        relation: c.relation ?? null,
      })),
      share: {
        active: Boolean(share),
        expiresAt: share ? share.expiresAt.toISOString() : null,
      },
      canShare,
    };
  }

  /**
   * A new private link for family. The token is returned once and only its
   * hash is kept; an older link for the trip stops working.
   */
  async createShare(
    userId: string,
    tripId: string,
  ): Promise<{ token: string; expiresAt: string }> {
    const { trip, access } = await this.itineraries.get(userId, tripId);
    if (access !== 'owner') {
      throw new ForbiddenException("Only the trip's owner can share it.");
    }
    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(
      new Date(trip.endDate).getTime() + SHARE_GRACE_MS,
    );

    await this.revokeShare(userId, tripId);
    await this.shareModel.create({
      tripId: trip._id,
      ownerUserId: new Types.ObjectId(userId),
      tokenHash: hashToken(token),
      expiresAt,
    });

    return { token, expiresAt: expiresAt.toISOString() };
  }

  async revokeShare(userId: string, tripId: string): Promise<void> {
    if (!Types.ObjectId.isValid(tripId)) {
      throw new NotFoundException('Trip not found');
    }

    await this.shareModel.updateMany(
      {
        tripId: new Types.ObjectId(tripId),
        ownerUserId: new Types.ObjectId(userId),
        revokedAt: null,
      },
      { $set: { revokedAt: new Date() } },
    );
  }

  /**
   * What family sees: the plan and the numbers, no prices, notes or
   * account details. A 404 for anything unknown, revoked or expired, so
   * links can't be probed.
   */
  async sharedTrip(token: string): Promise<SharedTripView> {
    const share = /^[A-Za-z0-9_-]{20,64}$/.test(token)
      ? await this.shareModel
          .findOne({
            tokenHash: hashToken(token),
            revokedAt: null,
            expiresAt: { $gt: new Date() },
            isDeleted: false,
          })
          .lean<TripShare & { _id: Types.ObjectId }>()
      : null;

    if (!share)
      throw new NotFoundException('This link has expired or was turned off.');

    const owner = share.ownerUserId.toString();
    const itinerary = await this.itineraries
      .get(owner, share.tripId.toString())
      .catch(() => {
        throw new NotFoundException('This link has expired or was turned off.');
      });
    const profile = await this.profileModel
      .findOne({ userId: share.ownerUserId })
      .select('preferredName')
      .lean<Pick<UserProfile, 'preferredName'>>();

    const destination = destinationOf(itinerary);
    const code = destination
      ? await destinationCountry(destination).catch(() => null)
      : null;
    const emergency = emergencyFor(code);
    const stay = stayOf(itinerary);
    const travel = travelOf(itinerary.context?.options ?? null);
    const { trip } = itinerary;

    return {
      sharedBy: profile?.preferredName ?? 'A Voyager traveler',
      destination,
      startDate: isoDay(trip.startDate),
      endDate: isoDay(trip.endDate),
      travelers: trip.totalTravelers ?? 1,
      stay: stay
        ? {
            name: stay.name,
            mapUrl: stay.position
              ? `https://www.openstreetmap.org/?mlat=${stay.position.latitude}&mlon=${stay.position.longitude}#map=16/${stay.position.latitude}/${stay.position.longitude}`
              : null,
          }
        : null,
      travel,
      days: itinerary.stays.flatMap((s) =>
        s.days.map((day) => ({
          date: isoDay(day.date),
          title: day.title ?? `Day ${day.dayNumber}`,
          plans: day.activities
            .filter(
              (a) =>
                a.status !== ActivityStatus.SKIPPED &&
                a.status !== ActivityStatus.CANCELLED,
            )
            .map((a) => ({ time: clock(a.startTime), title: a.title })),
        })),
      ),
      emergency: { country: emergency.country, numbers: emergency.numbers },
      consular:
        code !== null && code !== 'IN'
          ? missionLink(code, emergency.country)
          : null,
      expiresAt: share.expiresAt.toISOString(),
    };
  }

  private liveShare(tripId: string) {
    return this.shareModel
      .findOne({
        tripId: new Types.ObjectId(tripId),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
        isDeleted: false,
      })
      .select('expiresAt')
      .lean<{ expiresAt: Date }>();
  }
}

/** The destination as planned: the first stay's title. */
function destinationOf(itinerary: Itinerary): string {
  return itinerary.stays[0]?.title ?? '';
}

/** The hotel the plan uses, with coordinates when the planner had them. */
function stayOf(itinerary: Itinerary): {
  name: string;
  position: { latitude: number; longitude: number } | null;
} | null {
  const context = itinerary.context;
  const name = context?.stay?.name;
  if (!name) return null;

  const hotels: HotelOption[] = context.options?.hotels.items ?? [];
  const wanted = name.trim().toLowerCase();
  const hotel =
    hotels.find((h) => h.id === context.picks?.hotelId) ??
    hotels.find((h) => h.name.trim().toLowerCase() === wanted);

  return {
    name,
    position:
      hotel?.latitude !== undefined && hotel.longitude !== undefined
        ? { latitude: hotel.latitude, longitude: hotel.longitude }
        : null,
  };
}

/** The way there the plan was built around, in plain words. */
function travelOf(options: TripOptions | null): SharedTripView['travel'] {
  const travel = options?.travel;
  const chosen =
    travel?.items.find((o) => o.id === travel.chosenId) ??
    travel?.items.find((o) => o.recommended);
  if (!chosen) return null;

  return {
    title: chosen.title,
    legs: chosen.legs.map(
      (l) => `${l.mode.replace('_', ' ')}: ${l.from} to ${l.to}`,
    ),
  };
}
