/**
 * Supported currencies and their minor-unit exponents (ISO 4217).
 * INR has 2 decimals (paise), JPY has 0. Add currencies here only — every
 * other module derives from this table.
 */
export const CURRENCY_EXPONENT = {
  INR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  SGD: 2,
  AED: 2,
  JPY: 0,
} as const;

export type CurrencyCode = keyof typeof CURRENCY_EXPONENT;

export const SUPPORTED_CURRENCIES = Object.keys(CURRENCY_EXPONENT) as [CurrencyCode, ...CurrencyCode[]];

export function isCurrencyCode(value: string): value is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCY_EXPONENT, value);
}

export function exponentOf(currency: CurrencyCode): number {
  return CURRENCY_EXPONENT[currency];
}
