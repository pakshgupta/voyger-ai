/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import axios, { AxiosInstance } from 'axios';

import {
  CurrencyConversionRequest,
  CurrencyConversionResponse,
  CurrencyProvider,
  CurrencyRateRequest,
  CurrencyRateResponse,
} from './currency-provider.interface';

@Injectable()
export class FrankfurterProvider implements CurrencyProvider {
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: 'https://api.frankfurter.dev/v2',

      timeout: 5000,
    });
  }

  async rates(request: CurrencyRateRequest): Promise<CurrencyRateResponse> {
    try {
      const response = await this.client.get('/rates', {
        params: {
          base: request.base,

          ...(request.symbols?.length && {
            quotes: request.symbols.join(','),
          }),
        },
      });

      const rates: Record<string, number> = {};

      for (const item of response.data ?? []) {
        rates[item.quote] = Number(item.rate);
      }

      return {
        base: request.base,

        rates,

        date: response.data?.[0]?.date,

        provider: 'frankfurter',
      };
    } catch {
      throw new ServiceUnavailableException('Frankfurter provider failed.');
    }
  }

  async convert(
    request: CurrencyConversionRequest,
  ): Promise<CurrencyConversionResponse> {
    try {
      const response = await this.client.get(
        `/rate/${request.from}/${request.to}`,
      );

      const rate = Number(response.data.rate);

      return {
        amount: request.amount,
        from: request.from,
        to: request.to,
        rate,
        convertedAmount: request.amount * rate,
        date: response.data.date,

        provider: 'frankfurter',
      };
    } catch {
      throw new ServiceUnavailableException('Frankfurter conversion failed.');
    }
  }
}
