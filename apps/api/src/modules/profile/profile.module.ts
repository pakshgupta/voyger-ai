import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserProfileSchema } from 'src/models/profile/userProfile.model';
import { TripStaySchema } from 'src/models/stay/tripStay.model';

import { MemoryModule } from '../memory/memory.module';
import { ReflectionModule } from '../reflection/reflection.module';
import { TravelDNAModule } from '../travelDNA/travelDNA.module';
import { TripModule } from '../trip/trip.module';
import { UserModule } from '../user/user.module';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'UserProfile', schema: UserProfileSchema },
      { name: 'TripStay', schema: TripStaySchema },
    ]),
    UserModule,
    TripModule,
    MemoryModule,
    ReflectionModule,
    TravelDNAModule,
  ],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class ProfileModule {}
