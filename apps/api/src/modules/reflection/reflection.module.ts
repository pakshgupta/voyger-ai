import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TripModule } from '../trip/trip.module';
import { ReflectionSchema } from 'src/models/reflection/reflection.model';
import { ReflectionController } from './reflection.controller';
import { ReflectionRepository } from './reflection.repository';
import { ReflectionService } from './reflection.service';

@Module({
  imports: [
    TripModule,
    MongooseModule.forFeature([
      {
        name: 'Reflection',
        schema: ReflectionSchema,
      },
    ]),
  ],

  controllers: [ReflectionController],
  providers: [ReflectionRepository, ReflectionService],
  exports: [ReflectionRepository, ReflectionService],
})
export class ReflectionModule {}
