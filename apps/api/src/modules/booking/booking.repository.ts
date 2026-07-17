import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '../../common/database/base.repository';
import { Booking, BookingDocument } from '../../models/booking/booking.model';

@Injectable()
export class BookingRepository extends BaseRepository<Booking> {
  constructor(
    @InjectModel('Booking')
    private readonly bookingModel: Model<BookingDocument>,
  ) {
    super(bookingModel);
  }

  findAllByTrip(tripId: string) {
    return this.bookingModel
      .find({
        tripId,
        isDeleted: false,
      })
      .sort({
        startAt: 1,
      })
      .exec();
  }

  findByIdAndTrip(id: string, tripId: string) {
    return this.bookingModel
      .findOne({
        _id: id,
        tripId,
        isDeleted: false,
      })
      .exec();
  }
}
