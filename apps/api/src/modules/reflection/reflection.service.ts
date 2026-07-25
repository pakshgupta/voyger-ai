import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ReflectionDto } from './dto/reflection.dto';
import { ReflectionRepository } from './reflection.repository';

@Injectable()
export class ReflectionService {
  constructor(private readonly reflectionRepository: ReflectionRepository) {}

  create(dto: ReflectionDto) {
    return this.reflectionRepository.create({
      ...dto,
      userId: new Types.ObjectId(dto.userId),
      tripId: new Types.ObjectId(dto.tripId),
      tripDayId: dto.tripDayId ? new Types.ObjectId(dto.tripDayId) : null,
    });
  }

  async findById(id: string) {
    const reflection = await this.reflectionRepository.findById(id);

    if (!reflection) {
      throw new NotFoundException('Reflection not found.');
    }

    return reflection;
  }

  findByTrip(tripId: string) {
    return this.reflectionRepository.findByTrip(tripId);
  }

  findByTripDay(tripDayId: string) {
    return this.reflectionRepository.findByTripDay(tripDayId);
  }

  findByUser(userId: string) {
    return this.reflectionRepository.findByUser(userId);
  }

  async update(id: string, dto: Partial<ReflectionDto>) {
    const updateData = {
      ...dto,
      ...(dto.userId && {
        userId: new Types.ObjectId(dto.userId),
      }),

      ...(dto.tripId && {
        tripId: new Types.ObjectId(dto.tripId),
      }),

      ...(dto.tripDayId && {
        tripDayId: new Types.ObjectId(dto.tripDayId),
      }),
    };

    const reflection = await this.reflectionRepository.updateById(
      id,
      updateData,
    );

    if (!reflection) {
      throw new NotFoundException('Reflection not found.');
    }

    return reflection;
  }

  async delete(id: string) {
    const reflection = await this.reflectionRepository.softDeleteById(id);

    if (!reflection) {
      throw new NotFoundException('Reflection not found.');
    }

    return reflection;
  }
}
