import { BadRequestException, Injectable } from '@nestjs/common';
import { CurrencyProviderRouter } from '../providers/currency/currency-provider.routes';
import { AITool } from './tool.interface';

export interface CurrencyToolInput {
  action: 'rates' | 'convert';
  base?: string;
  symbols?: string[];
  amount?: number;
  from?: string;
  to?: string;
}
@Injectable()
export class CurrencyTool implements AITool<CurrencyToolInput, unknown> {
  readonly definition = {
    name: 'currency',
    description: 'Gets exchange rates and converts amounts between currencies.',
  };

  constructor(private readonly currencyProvider: CurrencyProviderRouter) {}

  execute(_userId: string, input: CurrencyToolInput) {
    if (input.action === 'rates') {
      if (!input.base) {
        throw new BadRequestException('base currency is required.');
      }

      return this.currencyProvider.rates({
        base: input.base,

        symbols: input.symbols,
      });
    }

    if (input.action === 'convert') {
      if (input.amount === undefined || !input.from || !input.to) {
        throw new BadRequestException(
          'amount, from and to are required for currency conversion.',
        );
      }

      return this.currencyProvider.convert({
        amount: input.amount,
        from: input.from,
        to: input.to,
      });
    }

    throw new BadRequestException(
      `Unsupported currency action: ${input.action as string}`,
    );
  }
}
