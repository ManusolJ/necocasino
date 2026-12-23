import type { ExchangeTerms } from '@models/exchange-terms';

export interface Wallet {
  chips: number;
  points: number;
  exchange: ExchangeTerms;
}
