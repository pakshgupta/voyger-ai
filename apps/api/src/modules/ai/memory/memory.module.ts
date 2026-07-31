import { Module } from '@nestjs/common';

import { MemoryModule } from '../../memory/memory.module';
import { ReflectionModule } from '../../reflection/reflection.module';
import { TravelDNAModule } from '../../travelDNA/travelDNA.module';

import { AIMemoryService } from './memory.service';

import { MEMORY_PROVIDER } from './memory-tokens';
import { MongoDBMemoryProvider } from './providers/mongodb-memory.provider';

@Module({
  imports: [MemoryModule, ReflectionModule, TravelDNAModule],

  providers: [
    AIMemoryService,

    MongoDBMemoryProvider,

    {
      provide: MEMORY_PROVIDER,
      useExisting: MongoDBMemoryProvider,
    },
  ],

  exports: [AIMemoryService],
})
export class AIMemoryModule {}
