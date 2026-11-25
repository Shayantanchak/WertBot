# Signals engine

Move your existing indicator and backtest code here from
`legacy/backend/signals-service/src/` (RSI, MACD, Bollinger Bands, ATR, momentum,
walk-forward backtester).

How it plugs in:

1. Implement `MarketDataProvider` (`market-data.provider.ts`) for your candle vendor and
   register it in `engine.module.ts` under the `MARKET_DATA_PROVIDER` token.
2. On a schedule (e.g. every bar close), fetch candles → compute indicators → run the
   walk-forward check → build a `Signal` (from `@wertbot/contracts`) with a filled-in
   `explanation` (indicator values + backtest win rate / Sharpe / trades / `beatsBaseline`).
3. Call `SignalPublisher.publish(signal)`. It validates the signal and refuses `live`
   signals whose backtest does not beat the baseline.

Keep indicator functions pure (`candles in → numbers out`) and unit-test them with known
values, e.g. `rsi.spec.ts` comparing against a reference spreadsheet.

Before showing buy/sell calls to the public in India, check SEBI's research-analyst rules.
Until then, present signals as educational / paper-portfolio and always show the disclaimer.
