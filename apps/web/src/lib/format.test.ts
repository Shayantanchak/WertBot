import { describe, expect, it } from 'vitest';
import { formatMoney, formatPercent, formatRelative } from './format';

describe('formatMoney', () => {
  it('uses lakh grouping for INR in en-IN', () => {
    expect(formatMoney(12345678, 'INR', 'en-IN')).toBe('₹1,23,456.78');
  });

  it('formats USD in en-US', () => {
    expect(formatMoney(123456, 'USD', 'en-US')).toBe('$1,234.56');
  });

  it('respects zero-decimal currencies', () => {
    expect(formatMoney(1500, 'JPY', 'en-US')).toBe('¥1,500');
  });

  it('can always show the sign for gains and losses', () => {
    expect(formatMoney(5000, 'INR', 'en-IN', { signDisplay: 'always' })).toBe('+₹50.00');
  });
});

describe('formatPercent / formatRelative', () => {
  it('formats a ratio as a percentage', () => {
    expect(formatPercent(0.1234, 'en-US')).toBe('12.3%');
  });

  it('describes recent times relatively', () => {
    const now = new Date('2026-10-29T10:00:00Z');
    expect(formatRelative(new Date('2026-10-29T09:58:00Z'), now, 'en-US')).toBe('2 minutes ago');
  });
});
