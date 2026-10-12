import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ReflectionMood } from 'src/models/reflection/reflection.enums';
import { ReflectionService } from './reflection.service';
import { CreateReflectionSchema } from './schema/reflection.schema';

const oid = () => new Types.ObjectId();

function setup() {
  const repo = {
    create: jest.fn((data: unknown) => Promise.resolve(data)),
    findById: jest.fn(),
    findByTrip: jest.fn(),
    findByUser: jest.fn(),
    updateById: jest.fn(),
    softDeleteById: jest.fn().mockResolvedValue({}),
  };
  const trips = { findByIdAndOwner: jest.fn() };
  const service = new ReflectionService(repo as never, trips as never);

  return { service, repo, trips };
}

describe('ReflectionService', () => {
  const me = oid().toString();
  const stranger = oid();

  const mine = (overrides = {}) => ({
    _id: oid(),
    userId: new Types.ObjectId(me),
    isDeleted: false,
    ...overrides,
  });

  describe('create', () => {
    it('stamps the caller as owner and requires an owned trip', async () => {
      const { service, repo, trips } = setup();
      const tripId = oid().toString();
      trips.findByIdAndOwner.mockResolvedValue({ _id: tripId });

      await service.create(
        me,
        CreateReflectionSchema.parse({ tripId, title: 't', summary: 's' }),
      );

      expect(trips.findByIdAndOwner).toHaveBeenCalledWith(tripId, me);
      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: new Types.ObjectId(me),
          tripId: new Types.ObjectId(tripId),
          mood: ReflectionMood.UNKNOWN,
        }),
      );
    });

    it("refuses to attach a reflection to someone else's trip", async () => {
      const { service, repo, trips } = setup();
      trips.findByIdAndOwner.mockResolvedValue(null);

      await expect(
        service.create(
          me,
          CreateReflectionSchema.parse({
            tripId: oid().toString(),
            title: 't',
            summary: 's',
          }),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('ownership', () => {
    it("treats another user's reflection as not found for read, update and delete", async () => {
      const { service, repo } = setup();
      const id = oid().toString();
      repo.findById.mockResolvedValue(mine({ userId: stranger }));

      await expect(service.findOwned(me, id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(
        service.update(me, id, { title: 'hijack' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.delete(me, id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(repo.updateById).not.toHaveBeenCalled();
      expect(repo.softDeleteById).not.toHaveBeenCalled();
    });

    it('hides deleted reflections and malformed ids', async () => {
      const { service, repo } = setup();
      repo.findById.mockResolvedValue(mine({ isDeleted: true }));

      await expect(
        service.findOwned(me, oid().toString()),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.findOwned(me, 'nope')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('lets the owner update and delete', async () => {
      const { service, repo } = setup();
      const doc = mine();
      repo.findById.mockResolvedValue(doc);
      repo.updateById.mockResolvedValue({ ...doc, title: 'new' });

      await service.update(me, doc._id.toString(), { title: 'new' });
      await service.delete(me, doc._id.toString());

      expect(repo.updateById).toHaveBeenCalledWith(doc._id.toString(), {
        title: 'new',
      });
      expect(repo.softDeleteById).toHaveBeenCalledWith(doc._id.toString());
    });
  });

  it("only returns the caller's reflections for a trip they own", async () => {
    const { service, repo, trips } = setup();
    trips.findByIdAndOwner.mockResolvedValue({});
    const [a, b] = [mine(), mine({ userId: stranger })];
    repo.findByTrip.mockResolvedValue([a, b]);

    const result = await service.findByTrip(me, oid().toString());

    expect(result).toEqual([a]);
  });
});

describe('reflection schemas', () => {
  it('rejects client-supplied ownership and malformed input', () => {
    const base = { tripId: oid().toString(), title: 't', summary: 's' };

    expect(
      CreateReflectionSchema.parse({ ...base, userId: 'x' }),
    ).not.toHaveProperty('userId');
    expect(() =>
      CreateReflectionSchema.parse({ ...base, tripId: 'nope' }),
    ).toThrow();
    expect(() =>
      CreateReflectionSchema.parse({ ...base, rating: 9 }),
    ).toThrow();
  });
});
