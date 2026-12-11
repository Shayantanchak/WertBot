import type { Signal } from '@wertbot/contracts';
import { SignalPublisher } from './signal-publisher.service';
import type { SignalsGateway } from './signals.gateway';

const valid: Signal = {
  id: 's1',
  symbol: 'TCS.NS',
  timeframe: '1d',
  direction: 'long',
  confidence: 0.62,
  price: 4120.5,
  generatedAt: new Date().toISOString(),
  source: 'live',
  explanation: {
    indicators: [{ name: 'RSI(14)', value: 28.4, note: 'Below 30: oversold' }],
    backtest: { winRate: 0.57, sharpe: 1.31, trades: 84, period: 'walk-forward 3y', beatsBaseline: true },
  },
};

describe('SignalPublisher', () => {
  const broadcast = jest.fn();
  const gateway = { broadcast, connectedClients: () => 0 } as unknown as SignalsGateway;
  const publisher = new SignalPublisher(gateway);

  beforeEach(() => broadcast.mockClear());

  it('broadcasts a valid signal', () => {
    expect(publisher.publish(valid)).toBe(true);
    expect(broadcast).toHaveBeenCalledWith(expect.objectContaining({ symbol: 'TCS.NS' }));
  });

  it('drops a signal that breaks the contract', () => {
    expect(publisher.publish({ ...valid, confidence: 3 })).toBe(false);
    expect(broadcast).not.toHaveBeenCalled();
  });

  it('drops a live signal that does not beat the baseline', () => {
    const weak = {
      ...valid,
      explanation: {
        ...valid.explanation,
        backtest: { ...valid.explanation.backtest, beatsBaseline: false },
      },
    };
    expect(publisher.publish(weak)).toBe(false);
  });

  it('allows demo signals regardless of backtest', () => {
    const demo = {
      ...valid,
      source: 'demo' as const,
      explanation: {
        ...valid.explanation,
        backtest: { ...valid.explanation.backtest, beatsBaseline: false },
      },
    };
    expect(publisher.publish(demo)).toBe(true);
  });
});
