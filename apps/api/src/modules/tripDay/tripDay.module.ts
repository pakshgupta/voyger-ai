import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TripDaySchema } from 'src/models/day/tripDay.model';
import { TripStayModule } from '../tripStay/tripStay.module';
import { TripDayController } from './tripDay.controller';
import { TripDayRepository } from './tripDay.repository';
import { TripDayService } from './tripDay.service';

@Module({
  imports: [
    TripStayModule,
    MongooseModule.forFeature([
      {
        name: 'TripDay',
        schema: TripDaySchema,
      },
    ]),
  ],
  controllers: [TripDayController],
  providers: [TripDayService, TripDayRepository],
  exports: [TripDayService, TripDayRepository],
})
export class TripDayModule {}
