import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { UserSchema } from 'src/modules/user/user.model';
import { AiDailyUsageSchema } from './ai-daily-usage.model';
import { AiQuotaInterceptor } from './ai-quota.interceptor';
import { AiQuotaService } from './ai-quota.service';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'User', schema: UserSchema },
      { name: 'AiDailyUsage', schema: AiDailyUsageSchema },
    ]),
  ],
  providers: [
    AiQuotaService,
    { provide: APP_INTERCEPTOR, useClass: AiQuotaInterceptor },
  ],
  exports: [AiQuotaService],
})
export class AiQuotaModule {}
