import { Injectable } from '@nestjs/common';

import { ProviderConfigService } from '../../../config';

import { OpenMeteoProvider } from './open-meteo.provider';
import { OpenWeatherProvider } from './open-weather.provider';
import { WeatherProvider } from './weather-provider.interface';

@Injectable()
export class WeatherProviderFactory {
  constructor(
    private readonly providerConfig: ProviderConfigService,
    private readonly openWeatherProvider: OpenWeatherProvider,
    private readonly openMeteoProvider: OpenMeteoProvider,
  ) {}

  getProvider(): WeatherProvider {
    const weatherConfig = this.providerConfig.weather;

    switch (true) {
      case weatherConfig.enabled:
        return this.openWeatherProvider;

      default:
        return this.openMeteoProvider;
    }
  }
}
