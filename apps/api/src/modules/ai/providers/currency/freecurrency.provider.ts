/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import axios, { AxiosInstance } from 'axios';

import {
  CurrencyConversionRequest,
  CurrencyConversionResponse,
  CurrencyProvider,
  CurrencyRateRequest,
  CurrencyRateResponse,
} from './currency-provider.interface';

@Injectable()
export class FreeCurrencyProvider implements CurrencyProvider {
  private readonly client: AxiosInstance;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.getOrThrow<string>('FREECURRENCY_API_KEY');

    this.client = axios.create({
      baseURL: 'https://api.freecurrencyapi.com/api/v2',

      timeout: 5000,
    });
  }

  async rates(request: CurrencyRateRequest): Promise<CurrencyRateResponse> {
    try {
      const response = await this.client.get('/latest', {
        params: {
          apikey: this.apiKey,
          base_currency: request.base,
          currencies: request.symbols?.join(','),
        },
      });

      return {
        base: response.data.data ? request.base : request.base,
        rates: response.data.data ?? {},
        provider: 'freecurrencyapi',
      };
    } catch {
      throw new ServiceUnavailableException('FreeCurrencyAPI provider failed.');
    }
  }

  async convert(
    request: CurrencyConversionRequest,
  ): Promise<CurrencyConversionResponse> {
    const response = await this.rates({
      base: request.from,

      symbols: [request.to],
    });

    const rate = response.rates[request.to];

    if (typeof rate !== 'number') {
      throw new ServiceUnavailableException(
        `Exchange rate ${request.from}/${request.to} was not returned.`,
      );
    }

    return {
      amount: request.amount,
      from: request.from,
      to: request.to,
      rate,
      convertedAmount: request.amount * rate,
      provider: 'freecurrencyapi',
    };
  }
}
