import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { redisOptions } from '../redis/redis-options';
import { BullMQService } from './bullmq.service';
import { QueueNames } from './queue.constants';

@Global()
@Module({
  imports: [
    ConfigModule,

    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisOptions(config),
      }),
    }),

    BullModule.registerQueue(
      { name: QueueNames.REMINDER },
      { name: QueueNames.EMAIL },
      { name: QueueNames.AI },
      { name: QueueNames.MEDIA },
      { name: QueueNames.WEATHER },
      { name: QueueNames.NOTIFICATION },
    ),
  ],

  providers: [BullMQService],

  exports: [BullMQService],
})
export class BullMQModule {}
