import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BaseRepository } from '../../common/database/base.repository';
import { Memory, MemoryDocument } from '../../models/memory/memory.model';

@Injectable()
export class MemoryRepository extends BaseRepository<Memory> {
  constructor(
    @InjectModel('Memory')
    private readonly memoryModel: Model<MemoryDocument>,
  ) {
    super(memoryModel);
  }

  findAllByUser(userId: string) {
    return this.memoryModel
      .find({
        userId,
        isDeleted: false,
        isArchived: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findAllByTrip(userId: string, tripId: string) {
    return this.memoryModel
      .find({
        userId,
        tripId,
        isDeleted: false,
        isArchived: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByIdAndUser(id: string, userId: string) {
    return this.memoryModel
      .findOne({
        _id: id,
        userId,
        isDeleted: false,
      })
      .exec();
  }
}
