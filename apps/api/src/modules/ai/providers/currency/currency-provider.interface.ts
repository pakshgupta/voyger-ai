export interface CurrencyRateRequest {
  base: string;
  symbols?: string[];
}

export interface CurrencyConversionRequest {
  amount: number;
  from: string;
  to: string;
}

export interface CurrencyRateResponse {
  base: string;
  rates: Record<string, number>;
  date?: string;
  provider: string;
}

export interface CurrencyConversionResponse {
  amount: number;
  from: string;
  to: string;
  rate: number;
  convertedAmount: number;
  date?: string;
  provider: string;
}

export interface CurrencyProvider {
  rates(request: CurrencyRateRequest): Promise<CurrencyRateResponse>;

  convert(
    request: CurrencyConversionRequest,
  ): Promise<CurrencyConversionResponse>;
}
