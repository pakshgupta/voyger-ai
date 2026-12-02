import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AiQuotaModule } from './common/ai-quota';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { BullMQModule } from './common/queue';
import { RedisModule } from './common/redis/redis.module';
import { StorageModule } from './common/storage/storage.module';
import { DatabaseModule } from './config';
import { ApplicationConfigModule } from './config/config.module';
import { validateEnv } from './config/env.validation';
import { ActivityModule } from './modules/activity/activity.module';
import { AIModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingModule } from './modules/booking/booking.module';
import { BudgetModule } from './modules/budget/budget.module';
import { ExpenseModule } from './modules/expense/expense.module';
import { MediaModule } from './modules/media/media.module';
import { MemoryModule } from './modules/memory/memory.module';
import { NotificationModule } from './modules/notification/notification.module';
import { ReflectionModule } from './modules/reflection/reflection.module';
import { ReminderModule } from './modules/reminder/reminder.module';
import { StayLocationModule } from './modules/stayLocation/stayLocation.module';
import { HealthModule } from './modules/health/health.module';
import { TodayModule } from './modules/today/today.module';
import { TravelDNAModule } from './modules/travelDNA/travelDNA.module';
import { TravelerModule } from './modules/traveler/traveler.module';
import { TripModule } from './modules/trip/trip.module';
import { TripDayModule } from './modules/tripDay/tripDay.module';
import { ProfileModule } from './modules/profile/profile.module';
import { SafetyModule } from './modules/safety/safety.module';
import { PreviewModule } from './modules/preview/preview.module';
import { GroupModule } from './modules/group/group.module';
import { TripPlanningModule } from './modules/tripPlanning/tripPlanning.module';
import { UserModule } from './modules/user/user.module';
import { WeatherModule } from './modules/weather/weather.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath: ['.env.local', '.env'],
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    ApplicationConfigModule,
    DatabaseModule,
    AiQuotaModule,
    UserModule,
    AuthModule,
    TripModule,
    SafetyModule,
    PreviewModule,
    GroupModule,
    TravelerModule,
    TripDayModule,
    ActivityModule,
    StayLocationModule,
    StorageModule,
    MediaModule,
    MemoryModule,
    BudgetModule,
    ExpenseModule,
    BookingModule,
    NotificationModule,
    ReminderModule,
    WeatherModule,
    BullMQModule,
    ReflectionModule,
    TravelDNAModule,
    AIModule,
    TripPlanningModule,
    ProfileModule,
    TodayModule,
    HealthModule,
    RedisModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
