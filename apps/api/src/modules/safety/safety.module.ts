import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserProfileSchema } from 'src/models/profile/userProfile.model';
import { TripShareSchema } from 'src/models/tripShare/tripShare.model';
import { TripPlanningModule } from '../tripPlanning/tripPlanning.module';
import { SafetyController } from './safety.controller';
import { SafetyService } from './safety.service';
import { SharedTripController } from './shared-trip.controller';

@Module({
  imports: [
    TripPlanningModule,
    MongooseModule.forFeature([
      { name: 'TripShare', schema: TripShareSchema },
      { name: 'UserProfile', schema: UserProfileSchema },
    ]),
  ],
  controllers: [SafetyController, SharedTripController],
  providers: [SafetyService],
})
export class SafetyModule {}
