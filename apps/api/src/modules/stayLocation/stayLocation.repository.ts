import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  StayLocation,
  StayLocationDocument,
} from 'src/models/stayLocation/stayLocation.model';
import { BaseRepository } from '../../common/database/base.repository';

@Injectable()
export class StayLocationRepository extends BaseRepository<StayLocation> {
  constructor(
    @InjectModel('StayLocation')
    private readonly stayLocationModel: Model<StayLocationDocument>,
  ) {
    super(stayLocationModel);
  }

  findByTripStay(tripStayId: string) {
    return this.stayLocationModel.findOne({
      tripStayId,
      isDeleted: false,
    });
  }
}
