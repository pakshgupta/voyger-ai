import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { MediaService } from './media.service';

const id = () => new Types.ObjectId().toString();

function setup({
  role = 'owner',
  planOnTrip = true,
  stored = null,
  tripPhotos = [],
}: {
  /** Your role on the trip; null when you're not on it. */
  role?: 'owner' | 'member' | null;
  planOnTrip?: boolean;
  stored?: Record<string, unknown> | null;
  tripPhotos?: Record<string, unknown>[];
} = {}) {
  const repository = {
    create: jest.fn((doc: Record<string, unknown>) => Promise.resolve(doc)),
    findOne: jest.fn(() => Promise.resolve(stored)),
    findByTrip: jest.fn(() =>
      Promise.resolve(tripPhotos.map((p) => ({ ...p, toJSON: () => p }))),
    ),
    updateById: jest.fn((_: string, update: unknown) =>
      Promise.resolve(update),
    ),
    softDeleteById: jest.fn(),
  };
  const storage = {
    upload: jest.fn(() =>
      Promise.resolve({
        storageKey: 'k',
        secureUrl: 'https://res.cloudinary.com/x/image/upload/k.jpg',
        mimeType: 'image/jpeg',
        provider: 'cloudinary',
        width: 4000,
        height: 3000,
      }),
    ),
    delete: jest.fn(),
  };
  const travelerId = new Types.ObjectId();
  const access = {
    activityOnTrip: jest.fn(() => Promise.resolve(planOnTrip)),
    roleOn: jest.fn(() => Promise.resolve(role && { role, travelerId })),
    namesOn: jest.fn(() => Promise.resolve(new Map([[ASHA, 'Asha']]))),
  };

  const service = new MediaService(
    repository as never,
    storage as never,
    access as never,
  );

  return { service, repository, storage, access, travelerId };
}

const ASHA = new Types.ObjectId().toString();
const RAVI = new Types.ObjectId().toString();

const file = {
  buffer: Buffer.from(''),
  mimetype: 'image/jpeg',
  originalname: 'a.jpg',
  size: 1,
};

describe('MediaService.upload', () => {
  it('stores a photo against a place on the trip, with its size', async () => {
    const t = setup();
    const tripId = id();
    const activityId = id();

    const saved = await t.service.upload(id(), file, {
      tripId,
      activityId,
      caption: 'Sunset from the castle',
      takenAt: new Date('2026-10-14T18:40:00Z'),
    });

    expect(t.access.activityOnTrip).toHaveBeenCalledWith(activityId, tripId);
    expect(saved).toMatchObject({
      caption: 'Sunset from the castle',
      width: 4000,
      height: 3000,
      takenAt: new Date('2026-10-14T18:40:00Z'),
    });
    expect(String(saved.activityId)).toBe(activityId);
  });

  it("refuses someone else's trip before uploading anything", async () => {
    const t = setup({ role: null });

    await expect(
      t.service.upload(id(), file, { tripId: id() }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(t.storage.upload).not.toHaveBeenCalled();
  });

  it('refuses a place from another trip', async () => {
    const t = setup({ planOnTrip: false });

    await expect(
      t.service.upload(id(), file, { tripId: id(), activityId: id() }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(t.storage.upload).not.toHaveBeenCalled();
  });

  it('ignores a capture time in the future', async () => {
    const t = setup();

    const saved = await t.service.upload(id(), file, {
      takenAt: new Date(Date.now() + 86_400_000),
    });

    expect(saved.takenAt).toBeNull();
  });
});

const photo = (by: string) => ({
  _id: new Types.ObjectId(),
  userId: new Types.ObjectId(by),
  tripId: new Types.ObjectId(),
  storageKey: 'k',
});

describe('MediaService on a shared trip', () => {
  it("shows everyone's trip photos, saying who added each", async () => {
    const t = setup({ role: 'member', tripPhotos: [photo(ASHA), photo(RAVI)] });

    const photos = await t.service.findByTrip(RAVI, id());

    expect(photos.map((p) => [p.addedBy, p.mine])).toEqual([
      ['Asha', false],
      [null, true],
    ]);
  });

  it("credits an upload to the uploader's own place on the trip", async () => {
    const t = setup({ role: 'member' });

    const saved = await t.service.upload(RAVI, file, {
      tripId: id(),
      travelerId: id(),
    });

    expect(saved.uploadedByTravelerId).toEqual(t.travelerId);
  });

  it("lets a friend place someone's photo, but not caption it", async () => {
    const t = setup({ role: 'member', stored: photo(ASHA) });

    await t.service.update(RAVI, id(), { activityId: id() });
    expect(t.repository.updateById).toHaveBeenCalledTimes(1);

    await expect(
      t.service.update(RAVI, id(), { caption: 'mine now' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("deletes: who added it or the trip's owner, not other friends", async () => {
    const asMember = setup({ role: 'member', stored: photo(ASHA) });
    await expect(asMember.service.delete(RAVI, id())).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(asMember.storage.delete).not.toHaveBeenCalled();

    const asOwner = setup({ role: 'owner', stored: photo(RAVI) });
    await asOwner.service.delete(ASHA, id());
    expect(asOwner.repository.softDeleteById).toHaveBeenCalled();
  });
});

describe('MediaService ownership', () => {
  it("treats a photo from a trip you're not on as not found", async () => {
    const t = setup({ role: null, stored: photo(ASHA) });

    await expect(t.service.findById(id(), id())).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      t.service.update(id(), id(), { caption: 'mine now' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(t.repository.updateById).not.toHaveBeenCalled();
  });

  it('only moves a photo to a place on its own trip', async () => {
    const t = setup({
      stored: {
        userId: new Types.ObjectId(RAVI),
        tripId: new Types.ObjectId(),
      },
      planOnTrip: false,
    });

    await expect(
      t.service.update(RAVI, id(), { activityId: id() }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
