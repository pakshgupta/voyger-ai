import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MemorySchema } from '../../models/memory/memory.model';
import { TripModule } from '../trip/trip.module';
import { MemoryController } from './memory.controller';
import { MemoryRepository } from './memory.repository';
import { MemoryService } from './memory.service';
import { MediaSchema } from '../../models/media/media.model';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'Memory',
        schema: MemorySchema,
      },
      { name: 'Media', schema: MediaSchema },
    ]),
    TripModule,
  ],
  controllers: [MemoryController],
  providers: [MemoryService, MemoryRepository],
  exports: [MemoryService, MemoryRepository],
})
export class MemoryModule {}
