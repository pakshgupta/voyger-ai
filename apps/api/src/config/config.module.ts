import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProviderConfigService } from './provider-config.service';

import {
  amadeusConfig,
  openAIConfig,
  openWeatherConfig,
  resendConfig,
} from './providers';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [openWeatherConfig, openAIConfig, amadeusConfig, resendConfig],
    }),
  ],
  providers: [ProviderConfigService],
  exports: [ProviderConfigService],
})
export class ApplicationConfigModule {}
