import { Inject, Injectable } from '@nestjs/common';

import {
  FRANKFURTER_PROVIDER,
  FREECURRENCY_PROVIDER,
} from '../provider.tokens';

import {
  CurrencyConversionRequest,
  CurrencyConversionResponse,
  type CurrencyProvider,
  CurrencyRateRequest,
  CurrencyRateResponse,
} from './currency-provider.interface';

@Injectable()
export class CurrencyProviderRouter implements CurrencyProvider {
  constructor(
    @Inject(FREECURRENCY_PROVIDER)
    private readonly primary: CurrencyProvider,

    @Inject(FRANKFURTER_PROVIDER)
    private readonly fallback: CurrencyProvider,
  ) {}

  async rates(request: CurrencyRateRequest): Promise<CurrencyRateResponse> {
    try {
      return await this.primary.rates(request);
    } catch {
      return this.fallback.rates(request);
    }
  }

  async convert(
    request: CurrencyConversionRequest,
  ): Promise<CurrencyConversionResponse> {
    try {
      return await this.primary.convert(request);
    } catch {
      return this.fallback.convert(request);
    }
  }
}
