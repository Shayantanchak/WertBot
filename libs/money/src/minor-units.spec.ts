import fc from 'fast-check';
import {
  add,
  allocate,
  applyBasisPoints,
  fromMinor,
  money,
  MoneyError,
  SUPPORTED_CURRENCIES,
  subtract,
  sum,
  toMinor,
} from './index';

const safeAmount = fc.integer({ min: -1_000_000_000_000, max: 1_000_000_000_000 });
const currency = fc.constantFrom(...SUPPORTED_CURRENCIES);

describe('toMinor / fromMinor', () => {
  it('parses common Indian formats', () => {
    expect(toMinor('1,23,456.78', 'INR')).toBe(12345678);
    expect(toMinor('₹ 99', 'INR')).toBe(9900);
    expect(toMinor('-0.5', 'INR')).toBe(-50);
    expect(toMinor('(250.00)', 'INR')).toBe(-25000);
    expect(toMinor('.75', 'USD')).toBe(75);
  });

  it('rejects garbage and extra precision instead of silently rounding', () => {
    expect(() => toMinor('abc', 'INR')).toThrow(MoneyError);
    expect(() => toMinor('', 'INR')).toThrow(MoneyError);
    expect(() => toMinor('1.234', 'INR')).toThrow(MoneyError);
    expect(() => toMinor('1.5', 'JPY')).toThrow(MoneyError);
  });

  it('round-trips every safe amount in every currency (property)', () => {
    fc.assert(
      fc.property(safeAmount, currency, (amount, cur) => {
        expect(toMinor(fromMinor(amount, cur), cur)).toBe(amount);
      }),
    );
  });
});

describe('arithmetic', () => {
  it('add is commutative and subtract undoes add (property)', () => {
    fc.assert(
      fc.property(safeAmount, safeAmount, (a, b) => {
        const x = money(a, 'INR');
        const y = money(b, 'INR');
        expect(add(x, y)).toEqual(add(y, x));
        expect(subtract(add(x, y), y)).toEqual(x);
      }),
    );
  });

  it('refuses to mix currencies', () => {
    expect(() => add(money(1, 'INR'), money(1, 'USD'))).toThrow(MoneyError);
  });

  it('sum of an empty list is zero', () => {
    expect(sum([], 'INR')).toEqual(money(0, 'INR'));
  });
});

describe('allocate', () => {
  it('splits 100 three ways as 34/33/33', () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
  });

  it('never loses or invents a minor unit (property)', () => {
    fc.assert(
      fc.property(
        safeAmount,
        fc
          .array(fc.integer({ min: 0, max: 1000 }), { minLength: 1, maxLength: 12 })
          .filter((r) => r.some((x) => x > 0)),
        (amount, ratios) => {
          const parts = allocate(amount, ratios);
          expect(parts).toHaveLength(ratios.length);
          expect(parts.reduce((a, b) => a + b, 0)).toBe(amount);
        },
      ),
    );
  });

  it('equal ratios give parts that differ by at most one (property)', () => {
    fc.assert(
      fc.property(safeAmount, fc.integer({ min: 1, max: 20 }), (amount, n) => {
        const parts = allocate(amount, Array(n).fill(1));
        expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
      }),
    );
  });
});

describe('applyBasisPoints', () => {
  it('computes 1.5% cashback on ₹1,000', () => {
    expect(applyBasisPoints(100000, 150)).toBe(1500);
  });

  it('rounds half away from zero', () => {
    expect(applyBasisPoints(1, 5000)).toBe(1);
    expect(applyBasisPoints(-1, 5000)).toBe(-1);
  });
});
