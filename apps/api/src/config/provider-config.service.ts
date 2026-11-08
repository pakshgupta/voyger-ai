import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import {
  amadeusConfig,
  openAIConfig,
  openWeatherConfig,
  resendConfig,
} from './providers';

@Injectable()
export class ProviderConfigService {
  constructor(
    @Inject(openWeatherConfig.KEY)
    private readonly openWeather: ConfigType<typeof openWeatherConfig>,

    @Inject(openAIConfig.KEY)
    private readonly openAI: ConfigType<typeof openAIConfig>,

    @Inject(amadeusConfig.KEY)
    private readonly amadeus: ConfigType<typeof amadeusConfig>,

    @Inject(resendConfig.KEY)
    private readonly resend: ConfigType<typeof resendConfig>,
  ) {}

  get weather() {
    return this.openWeather;
  }

  get ai() {
    return this.openAI;
  }

  get booking() {
    return this.amadeus;
  }

  get mail() {
    return this.resend;
  }
}
