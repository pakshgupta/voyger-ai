import { CurrencyCode } from "@/types";

export interface Budget {
  currency: CurrencyCode;

  total: number;

  planned: number;

  spent: number;

  remaining: number;
}
