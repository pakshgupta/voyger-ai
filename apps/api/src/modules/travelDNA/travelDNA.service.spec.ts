import { Types } from 'mongoose';
import { TravelDNACategory } from 'src/models/travelDNA/travelDNA.enums';
import { UpsertTravelDNASchema } from './dto/travelDNA.dto';
import { TravelDNAService } from './travelDNA.service';

function setup(existing: unknown) {
  const repo = {
    findByUserId: jest.fn().mockResolvedValue(existing),
    create: jest.fn((data: unknown) => Promise.resolve(data)),
    updateById: jest.fn((_id: string, data: unknown) => Promise.resolve(data)),
  };

  return { service: new TravelDNAService(repo as never), repo };
}

const traits = [
  { category: TravelDNACategory.FOOD, score: 80 },
  { category: TravelDNACategory.NATURE, score: 55 },
];

describe('TravelDNAService.upsert', () => {
  const userId = new Types.ObjectId().toString();

  it('creates Travel DNA the first time', async () => {
    const { service, repo } = setup(null);

    await service.upsert(userId, { traits });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        traits,
        userId: new Types.ObjectId(userId),
      }),
    );
    expect(repo.updateById).not.toHaveBeenCalled();
  });

  it('replaces traits and bumps the version afterwards', async () => {
    const id = new Types.ObjectId();
    const { service, repo } = setup({ _id: id, version: 3 });

    await service.upsert(userId, { traits });

    expect(repo.updateById).toHaveBeenCalledWith(
      id.toString(),
      expect.objectContaining({ traits, version: 4 }),
    );
    expect(repo.create).not.toHaveBeenCalled();
  });
});

describe('UpsertTravelDNASchema', () => {
  it('accepts valid traits', () => {
    expect(UpsertTravelDNASchema.parse({ traits }).traits).toHaveLength(2);
  });

  it('rejects duplicate categories, bad scores and unknown categories', () => {
    expect(() =>
      UpsertTravelDNASchema.parse({
        traits: [
          { category: 'food', score: 10 },
          { category: 'food', score: 20 },
        ],
      }),
    ).toThrow();
    expect(() =>
      UpsertTravelDNASchema.parse({
        traits: [{ category: 'food', score: 101 }],
      }),
    ).toThrow();
    expect(() =>
      UpsertTravelDNASchema.parse({ traits: [{ category: 'nope', score: 1 }] }),
    ).toThrow();
  });
});
