/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullMQService } from './bullmq.service';
import { QueueNames } from './queue.constants';

@Global()
@Module({
  imports: [
    ConfigModule,

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST'),
          port: config.get('REDIS_PORT'),
          password: config.get('REDIS_PASSWORD'),
        },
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
