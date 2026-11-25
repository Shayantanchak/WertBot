import { exponentOf, type CurrencyCode } from './currency';

/**
 * All money is stored and computed as an integer count of minor units
 * (paise for INR, cents for USD). Floats never touch a balance.
 */
export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoneyError';
  }
}

function assertSafe(n: number, label = 'amount'): number {
  if (!Number.isSafeInteger(n)) {
    throw new MoneyError(`${label} ${n} is not a safe integer number of minor units`);
  }
  return n === 0 ? 0 : n; // normalise -0
}

export function money(amountMinor: number, currency: CurrencyCode): Money {
  return { amountMinor: assertSafe(amountMinor), currency };
}

/**
 * Parse a decimal string ("1,23,456.78", "-12.5", "₹ 99") into minor units.
 * Grouping commas, spaces, underscores and common currency symbols are ignored.
 * More fractional digits than the currency allows throws (no silent rounding).
 */
export function toMinor(input: string, currency: CurrencyCode): number {
  const exp = exponentOf(currency);
  const cleaned = input
    .trim()
    .replace(/[,_\s]/g, '')
    .replace(/^[₹$€£¥]|^(INR|USD|EUR|GBP|SGD|AED|JPY)/i, '');

  // Accounting negatives: "(123.45)" means -123.45
  const accounting = /^\((.*)\)$/.exec(cleaned);
  const normalised = accounting ? `-${accounting[1]}` : cleaned;

  const match = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(normalised);
  if (!match || (match[2] === '' && (match[3] ?? '') === '')) {
    throw new MoneyError(`"${input}" is not a valid amount`);
  }
  const [, sign, intPart = '', fracPart = ''] = match;
  if (fracPart.length > exp) {
    throw new MoneyError(`"${input}" has more than ${exp} decimal places for ${currency}`);
  }

  const digits = `${intPart || '0'}${fracPart.padEnd(exp, '0')}`;
  const big = BigInt(digits) * (sign === '-' ? -1n : 1n);
  if (big > BigInt(Number.MAX_SAFE_INTEGER) || big < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new MoneyError(`"${input}" is too large`);
  }
  return assertSafe(Number(big));
}

/** Format minor units as a plain decimal string ("-1234.50"). For display use Intl in the UI. */
export function fromMinor(amountMinor: number, currency: CurrencyCode): string {
  assertSafe(amountMinor);
  const exp = exponentOf(currency);
  const negative = amountMinor < 0;
  const abs = Math.abs(amountMinor);
  if (exp === 0) return `${negative ? '-' : ''}${abs}`;
  const base = 10 ** exp;
  const whole = Math.floor(abs / base);
  const frac = String(abs % base).padStart(exp, '0');
  return `${negative ? '-' : ''}${whole}.${frac}`;
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.amountMinor - b.amountMinor, a.currency);
}

export function sum(items: readonly Money[], currency: CurrencyCode): Money {
  return items.reduce((acc, m) => add(acc, m), money(0, currency));
}

export function negate(m: Money): Money {
  return money(-m.amountMinor, m.currency);
}

/**
 * Split an amount by ratios without losing or inventing a single paisa
 * (largest-remainder method). allocate(100, [1, 1, 1]) -> [34, 33, 33].
 */
export function allocate(amountMinor: number, ratios: readonly number[]): number[] {
  assertSafe(amountMinor);
  if (ratios.length === 0) throw new MoneyError('ratios must not be empty');
  if (ratios.some((r) => !Number.isFinite(r) || r < 0)) {
    throw new MoneyError('ratios must be finite and non-negative');
  }
  const total = ratios.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new MoneyError('ratios must sum to more than zero');

  const sign = amountMinor < 0 ? -1 : 1;
  const abs = Math.abs(amountMinor);
  const raw = ratios.map((r) => (abs * r) / total);
  const parts = raw.map(Math.floor);
  let remainder = abs - parts.reduce((a, b) => a + b, 0);

  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((x, y) => y.frac - x.frac || x.index - y.index);

  for (let i = 0; remainder > 0; i = (i + 1) % order.length) {
    const slot = order[i];
    if (slot) {
      parts[slot.index] = (parts[slot.index] ?? 0) + 1;
      remainder -= 1;
    }
  }
  return parts.map((p) => (p === 0 ? 0 : p * sign));
}

/** Apply a rate expressed in basis points (1% = 100 bp), rounding half away from zero. */
export function applyBasisPoints(amountMinor: number, basisPoints: number): number {
  assertSafe(amountMinor);
  if (!Number.isInteger(basisPoints)) throw new MoneyError('basisPoints must be an integer');
  const big = BigInt(amountMinor) * BigInt(basisPoints);
  const q = big / 10000n;
  const r = big % 10000n;
  const absR = r < 0n ? -r : r;
  const rounded = absR * 2n >= 10000n ? q + (big < 0n ? -1n : 1n) : q;
  return assertSafe(Number(rounded));
}
