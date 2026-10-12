import { Injectable } from '@nestjs/common';

import { ensureFound, toObjectId } from '../../common/utils';
import { TravelDNADto, type UpsertTravelDNADto } from './dto/travelDNA.dto';
import { TravelDNARepository } from './travelDNA.repository';

@Injectable()
export class TravelDNAService {
  constructor(private readonly travelDNARepository: TravelDNARepository) {}

  async create(userId: string, dto: Omit<TravelDNADto, 'userId'>) {
    return this.travelDNARepository.create({
      ...dto,
      userId: toObjectId(userId),
    });
  }

  /**
   * Saves a newly calculated set of traits: creates the user's Travel DNA the
   * first time, and afterwards replaces the traits and bumps the version.
   */
  async upsert(userId: string, { traits }: UpsertTravelDNADto) {
    const existing = await this.travelDNARepository.findByUserId(userId);

    if (!existing) {
      return this.create(userId, { traits });
    }

    return ensureFound(
      await this.travelDNARepository.updateById(existing._id.toString(), {
        traits,
        lastCalculatedAt: new Date(),
        version: existing.version + 1,
      }),
      'Travel DNA',
    );
  }

  async findByUserId(userId: string) {
    return ensureFound(
      await this.travelDNARepository.findByUserId(userId),
      'Travel DNA',
    );
  }

  async updateByUserId(
    userId: string,
    dto: Partial<Omit<TravelDNADto, 'userId'>>,
  ) {
    const travelDNA = ensureFound(
      await this.travelDNARepository.findByUserId(userId),
      'Travel DNA',
    );

    return this.travelDNARepository.updateById(travelDNA._id.toString(), {
      ...dto,
    });
  }

  async deleteByUserId(userId: string) {
    const travelDNA = ensureFound(
      await this.travelDNARepository.findByUserId(userId),
      'Travel DNA',
    );

    return ensureFound(
      await this.travelDNARepository.softDeleteById(travelDNA._id.toString()),
      'Travel DNA',
    );
  }
}
