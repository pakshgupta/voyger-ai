import { request } from "../api";
import { currencyEndpoints } from "./endpoints";

export interface CurrencyInfo {
  code: string;
  name: string;
  /** As written locally, e.g. "₹". */
  symbol: string;
}

export interface ExchangeRate {
  from: string;
  to: string;
  /** How many `to` one `from` buys today. */
  rate: number;
}

export const currencyService = {
  /** Every currency a trip can be planned in (live rates exist for each). */
  list() {
    return request.get<CurrencyInfo[]>(currencyEndpoints.list);
  },

  rate(from: string, to: string) {
    return request.get<ExchangeRate>(currencyEndpoints.rate, {
      params: { from, to },
    });
  },
};
