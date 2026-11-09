import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExpenseSchema } from 'src/models/expense/expense.model';
import { UserProfileSchema } from 'src/models/profile/userProfile.model';
import { TravelerSchema } from 'src/models/traveler/traveler.model';
import { TripSchema } from 'src/models/trip/trip.model';
import { TripPlanContextSchema } from 'src/models/trip/tripPlanContext.model';
import { TripInviteSchema } from 'src/models/tripInvite/tripInvite.model';
import { TripPollSchema } from 'src/models/tripPoll/tripPoll.model';
import { UserSchema } from '../user/user.model';
import { GroupController } from './group.controller';
import { GroupService } from './group.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Trip', schema: TripSchema },
      { name: 'Traveler', schema: TravelerSchema },
      { name: 'Expense', schema: ExpenseSchema },
      { name: 'TripInvite', schema: TripInviteSchema },
      { name: 'TripPoll', schema: TripPollSchema },
      { name: 'UserProfile', schema: UserProfileSchema },
      { name: 'User', schema: UserSchema },
      { name: 'TripPlanContext', schema: TripPlanContextSchema },
    ]),
  ],
  controllers: [GroupController],
  providers: [GroupService],
  exports: [GroupService],
})
export class GroupModule {}
