// travelDNA.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from 'src/common/database/base.repository';
import { TravelDNA } from 'src/models/travelDNA/travelDNA.types';
import { toObjectId } from '../../common/utils';

@Injectable()
export class TravelDNARepository extends BaseRepository<TravelDNA> {
  constructor(
    @InjectModel('TravelDNA')
    private readonly travelDNAModel: Model<TravelDNA>,
  ) {
    super(travelDNAModel);
  }

  async findByUserId(userId: string) {
    return this.travelDNAModel
      .findOne({
        userId: toObjectId(userId),
        isDeleted: false,
      })
      .exec();
  }
}
