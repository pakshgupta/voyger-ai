import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import {
  Reflection,
  ReflectionDocument,
} from 'src/models/reflection/reflection.model';

@Injectable()
export class ReflectionRepository extends BaseRepository<Reflection> {
  constructor(
    @InjectModel('Reflection')
    private readonly reflectionModel: Model<ReflectionDocument>,
  ) {
    super(reflectionModel);
  }

  findByTrip(tripId: string) {
    return this.reflectionModel
      .find({
        tripId: new Types.ObjectId(tripId),
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByTripDay(tripDayId: string) {
    return this.reflectionModel
      .find({
        tripDayId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }

  findByUser(userId: string) {
    return this.reflectionModel
      .find({
        userId,
        isDeleted: false,
      })
      .sort({
        createdAt: -1,
      })
      .exec();
  }
}
