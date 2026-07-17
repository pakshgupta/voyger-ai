import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { TripStayService } from '../tripStay/tripStay.service';
import type { CreateStayLocationInput } from './schema/create-stay-location.schema';
import type { UpdateStayLocationInput } from './schema/update-stay-location.schema';
import { StayLocationRepository } from './stayLocation.repository';

@Injectable()
export class StayLocationService {
  constructor(
    private readonly stayLocationRepository: StayLocationRepository,
    private readonly tripStayService: TripStayService,
  ) {}

  async create(ownerUserId: string, payload: CreateStayLocationInput) {
    await this.tripStayService.ensureStayOwner(payload.tripStayId, ownerUserId);

    const existing = await this.stayLocationRepository.findByTripStay(
      payload.tripStayId,
    );

    if (existing) {
      throw new BadRequestException('Stay location already exists');
    }

    const { tripStayId, ...rest } = payload;

    return this.stayLocationRepository.create({
      tripStayId: new Types.ObjectId(tripStayId),

      ...rest,
    });
  }

  async findByTripStay(ownerUserId: string, tripStayId: string) {
    await this.tripStayService.ensureStayOwner(tripStayId, ownerUserId);

    return this.stayLocationRepository.findByTripStay(tripStayId);
  }

  async update(
    ownerUserId: string,
    id: string,
    payload: UpdateStayLocationInput,
  ) {
    const location = await this.stayLocationRepository.findById(id);

    if (!location) {
      throw new NotFoundException('Stay location not found');
    }

    await this.tripStayService.ensureStayOwner(
      location.tripStayId.toString(),
      ownerUserId,
    );

    return this.stayLocationRepository.updateById(id, payload);
  }

  async delete(ownerUserId: string, id: string) {
    const location = await this.stayLocationRepository.findById(id);

    if (!location) {
      throw new NotFoundException('Stay location not found');
    }

    await this.tripStayService.ensureStayOwner(
      location.tripStayId.toString(),
      ownerUserId,
    );

    return this.stayLocationRepository.softDeleteById(id);
  }
}
