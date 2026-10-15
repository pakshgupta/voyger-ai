import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { MediaService } from './media.service';

const id = () => new Types.ObjectId().toString();

function setup({
  ownsTrip = true,
  planOnTrip = true,
  stored = null as Record<string, unknown> | null,
} = {}) {
  const repository = {
    create: jest.fn((doc: Record<string, unknown>) => Promise.resolve(doc)),
    findOne: jest.fn(() => Promise.resolve(stored)),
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
  const trips = {
    findByIdAndOwner: jest.fn(() => Promise.resolve(ownsTrip ? {} : null)),
  };
  const access = {
    activityOnTrip: jest.fn(() => Promise.resolve(planOnTrip)),
  };

  const service = new MediaService(
    repository as never,
    storage as never,
    trips as never,
    access as never,
  );

  return { service, repository, storage, access };
}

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
    const t = setup({ ownsTrip: false });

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

describe('MediaService ownership', () => {
  it("treats another traveler's photo as not found", async () => {
    const t = setup({ stored: null });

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
      stored: { tripId: new Types.ObjectId() },
      planOnTrip: false,
    });

    await expect(
      t.service.update(id(), id(), { activityId: id() }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
