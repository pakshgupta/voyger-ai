import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { TripModule } from '../trip/trip.module';
import { TravelerController } from './traveler.controller';
import { TravelerRepository } from './traveler.repository';
import { TravelerService } from './traveler.service';

@Module({
  imports: [
    TripModule,
    MongooseModule.forFeature([{ name: 'Traveler', schema: TravelerSchema }]),
  ],
  controllers: [TravelerController],
  providers: [TravelerService, TravelerRepository],
  exports: [TravelerService, TravelerRepository],
})
export class TravelerModule {}
