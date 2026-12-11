import { exponentOf, type CurrencyCode } from '@wertbot/money';

/** The user's locale, falling back to Indian English (lakh/crore grouping). */
export function defaultLocale(): string {
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return 'en-IN';
}

const cache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, options);
    cache.set(key, f);
  }
  return f;
}

/**
 * Display-only formatting of integer minor units. Arithmetic stays in @wertbot/money;
 * the division here only feeds Intl for rendering.
 *   formatMoney(12345678, 'INR', 'en-IN') → "₹1,23,456.78"
 */
export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode,
  locale = defaultLocale(),
  opts: { signDisplay?: 'auto' | 'always' | 'exceptZero'; compact?: boolean } = {},
): string {
  const exp = exponentOf(currency);
  return nf(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: opts.compact ? 0 : exp,
    maximumFractionDigits: opts.compact ? 1 : exp,
    notation: opts.compact ? 'compact' : 'standard',
    signDisplay: opts.signDisplay ?? 'auto',
  }).format(amountMinor / 10 ** exp);
}

/** 0.1234 → "12.3%" */
export function formatPercent(ratio: number, locale = defaultLocale(), digits = 1): string {
  return nf(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(ratio);
}

export function formatNumber(value: number, locale = defaultLocale(), digits = 2): string {
  return nf(locale, { maximumFractionDigits: digits }).format(value);
}

/** "2 min ago", "yesterday" — for "last updated" labels. */
export function formatRelative(date: Date, now = new Date(), locale = defaultLocale()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}
