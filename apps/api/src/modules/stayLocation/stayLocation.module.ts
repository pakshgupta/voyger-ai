import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StayLocationSchema } from 'src/models/stayLocation/stayLocation.model';
import { TripStayModule } from '../tripStay/tripStay.module';
import { StayLocationController } from './stayLocation.controller';
import { StayLocationRepository } from './stayLocation.repository';
import { StayLocationService } from './stayLocation.service';

@Module({
  imports: [
    TripStayModule,
    MongooseModule.forFeature([
      {
        name: 'StayLocation',
        schema: StayLocationSchema,
      },
    ]),
  ],
  controllers: [StayLocationController],
  providers: [StayLocationService, StayLocationRepository],
  exports: [StayLocationService, StayLocationRepository],
})
export class StayLocationModule {}
