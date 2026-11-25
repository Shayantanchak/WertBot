// =============================================================================
// WertBot Shared Types — Financial Ledger & Money Math Unit Tests
// Tests integer minor currency units to prevent IEEE-754 precision drift
// =============================================================================

export class MoneyMath {
  /**
   * Converts a major decimal currency amount (e.g. 10.50) into integer minor units (1050)
   */
  static toMinorUnits(decimalAmount: number): number {
    return Math.round(decimalAmount * 100);
  }

  /**
   * Converts integer minor units (1050) back to formatted decimal amount (10.50)
   */
  static toMajorUnits(minorUnits: number): number {
    return minorUnits / 100;
  }

  /**
   * Safely adds integer minor units without IEEE-754 floating point drift
   */
  static add(aMinor: number, bMinor: number): number {
    if (!Number.isInteger(aMinor) || !Number.isInteger(bMinor)) {
      throw new TypeError('Currency operands must be integers in minor units');
    }
    return aMinor + bMinor;
  }

  /**
   * Safely subtracts integer minor units
   */
  static subtract(aMinor: number, bMinor: number): number {
    if (!Number.isInteger(aMinor) || !Number.isInteger(bMinor)) {
      throw new TypeError('Currency operands must be integers in minor units');
    }
    return aMinor - bMinor;
  }
}

describe('Money Math & Integer Minor Units Integrity', () => {
  it('eliminates IEEE-754 double precision drift (0.1 + 0.2 drift bug)', () => {
    // In IEEE-754 floating point:
    // 0.1 + 0.2 === 0.30000000000000004
    expect(0.1 + 0.2).not.toBe(0.3);

    // In WertBot integer minor units (10 cents + 20 cents === 30 cents):
    const tenCents = MoneyMath.toMinorUnits(0.1);
    const twentyCents = MoneyMath.toMinorUnits(0.2);
    const totalMinor = MoneyMath.add(tenCents, twentyCents);

    expect(totalMinor).toBe(30);
    expect(MoneyMath.toMajorUnits(totalMinor)).toBe(0.3);
  });

  it('accurately converts major amounts to integer minor units', () => {
    expect(MoneyMath.toMinorUnits(10.5)).toBe(1050);
    expect(MoneyMath.toMinorUnits(99.99)).toBe(9999);
    expect(MoneyMath.toMinorUnits(0.01)).toBe(1);
    expect(MoneyMath.toMinorUnits(0.0)).toBe(0);
  });

  it('accurately converts integer minor units to major units', () => {
    expect(MoneyMath.toMajorUnits(1050)).toBe(10.5);
    expect(MoneyMath.toMajorUnits(9999)).toBe(99.99);
    expect(MoneyMath.toMajorUnits(1)).toBe(0.01);
  });

  it('guards against non-integer minor unit arithmetic', () => {
    expect(() => MoneyMath.add(10.5, 20)).toThrow(TypeError);
    expect(() => MoneyMath.subtract(100, 20.2)).toThrow(TypeError);
  });
});
