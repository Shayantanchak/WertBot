import { LoginRequestSchema, RegisterRequestSchema, SignalSchema, SubscribeRequestSchema } from './index';

describe('contracts', () => {
  it('normalises email casing and whitespace', () => {
    const parsed = LoginRequestSchema.parse({ email: '  Me@Example.COM ', password: 'x' });
    expect(parsed.email).toBe('me@example.com');
  });

  it('enforces a minimum password length on register', () => {
    expect(RegisterRequestSchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(false);
  });

  it('uppercases and caps subscribed symbols', () => {
    expect(SubscribeRequestSchema.parse({ symbols: ['reliance.ns'] }).symbols).toEqual(['RELIANCE.NS']);
    expect(SubscribeRequestSchema.safeParse({ symbols: Array(21).fill('X') }).success).toBe(false);
  });

  it('rejects a signal without an explanation', () => {
    const result = SignalSchema.safeParse({
      id: '1',
      symbol: 'TCS.NS',
      timeframe: '1d',
      direction: 'long',
      confidence: 0.6,
      price: 4000,
      generatedAt: new Date().toISOString(),
      source: 'live',
    });
    expect(result.success).toBe(false);
  });
});
