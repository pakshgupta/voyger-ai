import { Injectable } from '@nestjs/common';

import { ensureFound, toObjectId } from '../../common/utils';
import { TravelDNADto } from './dto/travelDNA.dto';
import { TravelDNARepository } from './travelDNA.repository';

@Injectable()
export class TravelDNAService {
  constructor(private readonly travelDNARepository: TravelDNARepository) {}

  async create(dto: TravelDNADto) {
    return this.travelDNARepository.create({
      ...dto,
      userId: toObjectId(dto.userId),
    });
  }

  async findById(id: string) {
    return ensureFound(
      await this.travelDNARepository.findById(id),
      'Travel DNA',
    );
  }

  async findByUserId(userId: string) {
    return ensureFound(
      await this.travelDNARepository.findByUserId(userId),
      'Travel DNA',
    );
  }

  async updateByUserId(userId: string, dto: Partial<TravelDNADto>) {
    const travelDNA = ensureFound(
      await this.travelDNARepository.findByUserId(userId),
      'Travel DNA',
    );

    return this.travelDNARepository.updateById(travelDNA._id.toString(), {
      ...dto,
      ...(dto.userId && { userId: toObjectId(dto.userId) }),
    });
  }

  async delete(id: string) {
    return ensureFound(
      await this.travelDNARepository.softDeleteById(id),
      'Travel DNA',
    );
  }
}
