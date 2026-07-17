import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MemorySchema } from '../../models/memory/memory.model';
import { TripModule } from '../trip/trip.module';
import { MemoryController } from './memory.controller';
import { MemoryRepository } from './memory.repository';
import { MemoryService } from './memory.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'Memory',
        schema: MemorySchema,
      },
    ]),
    TripModule,
  ],
  controllers: [MemoryController],
  providers: [MemoryService, MemoryRepository],
  exports: [MemoryService, MemoryRepository],
})
export class MemoryModule {}
