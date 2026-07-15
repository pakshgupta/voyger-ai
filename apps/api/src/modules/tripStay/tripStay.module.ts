import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TripStaySchema } from 'src/models/stay/tripStay.model';
import { TripModule } from '../trip/trip.module';
import { TripStayController } from './tripStay.controller';
import { TripStayRepository } from './tripStay.repository';
import { TripStayService } from './tripStay.service';

@Module({
  imports: [
    TripModule,
    MongooseModule.forFeature([
      {
        name: 'TripStay',
        schema: TripStaySchema,
      },
    ]),
  ],
  controllers: [TripStayController],
  providers: [TripStayService, TripStayRepository],
  exports: [TripStayService, TripStayRepository],
})
export class TripStayModule {}
