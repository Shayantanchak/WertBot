import { useCallback, useEffect, useRef, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, ChevronDown, ChevronUp, Radio, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ConnectionPill } from '../../components/feedback/ConnectionPill';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Disclaimer } from '../../components/legal/Disclaimer';
import { SignalCard } from '../../components/signals/SignalCard';
import { GlassCard } from '../../components/ui/GlassCard';
import { GlassTabs, type GlassTab } from '../../components/ui/GlassTabs';
import { DEMO_WATCHLIST } from '../../lib/demo/demo-data';
import { useSignalsSocket } from '../../lib/realtime/useSignalsSocket';

function generateTicks(symbol: string, base: number, count: number) {
  const ticks = [];
  let price = base;
  for (let i = count; i >= 0; i--) {
    price = price + (Math.random() - 0.49) * (base * 0.001);
    ticks.push({ time: `${i}s`, price: parseFloat(price.toFixed(symbol.includes('/') ? 5 : 2)) });
  }
  return ticks.reverse();
}

const SYMBOLS = [
  { symbol: 'BTC/USDT', base: 67240, exchange: 'Binance', assetClass: 'Crypto' },
  { symbol: 'ETH/USDT', base: 3520, exchange: 'Binance', assetClass: 'Crypto' },
  { symbol: 'EUR/USD', base: 1.0852, exchange: 'OANDA', assetClass: 'Forex' },
  { symbol: 'GBP/USD', base: 1.294, exchange: 'OANDA', assetClass: 'Forex' },
];

const INITIAL_POSITIONS = [
  { symbol: 'BTC/USDT', side: 'LONG', entry: 65800, current: 67240, qty: 0.5, pnl: 720, pnlPct: 2.19 },
  { symbol: 'EUR/USD', side: 'SHORT', entry: 1.092, current: 1.0852, qty: 10000, pnl: 68, pnlPct: 0.62 },
];

type SignalTab = 'signals' | 'terminal';
const SIGNAL_TABS: GlassTab<SignalTab>[] = [
  { id: 'signals', label: 'Explainable Signals' },
  { id: 'terminal', label: 'Trading Terminal' },
];

export function TradingPage() {
  const [tab, setTab] = useState<SignalTab>('signals');
  const { status, signals, lastUpdated, error } = useSignalsSocket(DEMO_WATCHLIST);

  const [selectedSymbol, setSelectedSymbol] = useState(SYMBOLS[0]);
  const [chartData, setChartData] = useState(() => generateTicks(SYMBOLS[0].symbol, SYMBOLS[0].base, 60));
  const [currentPrice, setCurrentPrice] = useState(SYMBOLS[0].base);
  const [priceDirection, setPriceDirection] = useState<'up' | 'down'>('up');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'STOP_LOSS'>('MARKET');
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [positions, setPositions] = useState(INITIAL_POSITIONS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const intervalRef = useRef<number>();

  const formatPrice = useCallback(
    (val: number) =>
      selectedSymbol.symbol.includes('/') && selectedSymbol.base < 10 ? val.toFixed(5) : `$${val.toFixed(2)}`,
    [selectedSymbol],
  );

  useEffect(() => {
    intervalRef.current = window.setInterval(() => {
      setCurrentPrice((prev) => {
        const change = (Math.random() - 0.49) * selectedSymbol.base * 0.001;
        const next = parseFloat((prev + change).toFixed(selectedSymbol.symbol.includes('/') ? 5 : 2));
        setPriceDirection(next >= prev ? 'up' : 'down');
        setChartData((d) => [...d.slice(-59), { time: 'now', price: next }]);
        return next;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [selectedSymbol]);

  const selectSym = (sym: (typeof SYMBOLS)[0]) => {
    setSelectedSymbol(sym);
    setCurrentPrice(sym.base);
    setChartData(generateTicks(sym.symbol, sym.base, 60));
  };

  const handlePlaceOrder = async () => {
    const qtyNum = parseFloat(quantity);
    if (!quantity || Number.isNaN(qtyNum) || qtyNum <= 0) {
      toast.error('Please enter a valid quantity.');
      return;
    }

    setIsSubmitting(true);
    const execPrice = orderType === 'MARKET' ? currentPrice : parseFloat(price) || currentPrice;
    const orderSideLabel = orderSide === 'BUY' ? 'LONG' : 'SHORT';

    setPositions((prev) => [
      {
        symbol: selectedSymbol.symbol,
        side: orderSideLabel,
        entry: execPrice,
        current: currentPrice,
        qty: qtyNum,
        pnl: 0,
        pnlPct: 0,
      },
      ...prev,
    ]);
    setQuantity('');
    setIsSubmitting(false);
    toast.success(`${orderSide} ${qtyNum} ${selectedSymbol.symbol} @ ${formatPrice(execPrice)}`);
  };

  const handleClosePosition = (symbol: string) => {
    setPositions((prev) => prev.filter((p) => p.symbol !== symbol));
    toast.success(`Closed position for ${symbol}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">Walk-forward backtested signals & market terminal</p>
          <p className="text-lg font-semibold">Live market intelligence with full indicator transparency.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ConnectionPill status={status} lastUpdated={lastUpdated} />
          <GlassTabs tabs={SIGNAL_TABS} value={tab} onChange={setTab} label="Signals view" />
        </div>
      </div>

      {tab === 'signals' && (
        <GlassCard id="live-signals" title="Realtime Signal Stream">
          {error && <p className="mb-3 text-sm text-amber-300">{error}</p>}
          {signals.length === 0 ? (
            <div className="rounded-2xl bg-slate-950/60 p-4 text-slate-100">
              <EmptyState
                icon={Radio}
                title="Waiting for the next signal"
                description="Signals appear here as soon as a symbol on your watchlist triggers (or run apps/signals with DEMO_FEED=true)."
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {signals.map((s) => (
                <SignalCard key={s.id} signal={s} />
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {tab === 'terminal' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {SYMBOLS.map((sym) => {
              const active = selectedSymbol.symbol === sym.symbol;
              return (
                <button
                  key={sym.symbol}
                  type="button"
                  onClick={() => selectSym(sym)}
                  className={`glass-focus rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    active ? 'glass-pill text-white' : 'glass-card text-white/70 hover:text-white'
                  }`}
                >
                  {sym.symbol} · {sym.exchange}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <GlassCard id="symbol-ticker">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-white/50">
                        {selectedSymbol.symbol}
                      </p>
                      <p
                        className={`font-mono text-3xl font-bold ${
                          priceDirection === 'up' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {formatPrice(currentPrice)}
                      </p>
                    </div>
                    {priceDirection === 'up' ? (
                      <ChevronUp className="text-emerald-400" size={28} />
                    ) : (
                      <ChevronDown className="text-rose-400" size={28} />
                    )}
                  </div>
                  <div className="flex gap-6 text-sm">
                    <div>
                      <p className="text-xs text-white/50">Exchange</p>
                      <p className="font-mono font-semibold text-white">{selectedSymbol.exchange}</p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50">Asset Class</p>
                      <p className="font-mono font-semibold text-white">{selectedSymbol.assetClass}</p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50">Spread</p>
                      <p className="font-mono font-semibold text-white">0.0012%</p>
                    </div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard id="price-chart" title="Price Action — Live (1s ticks)">
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      interval={9}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatPrice(v)}
                      width={80}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'rgba(15, 23, 42, 0.92)',
                        border: '1px solid rgba(255,255,255,0.18)',
                        borderRadius: 12,
                        color: '#fff',
                      }}
                      formatter={(v: number) => [formatPrice(v), 'Price']}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke={priceDirection === 'up' ? '#34d399' : '#fb7185'}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </GlassCard>

              <GlassCard
                id="open-positions"
                title={`Paper Positions (${positions.length})`}
                action={<Zap size={16} className="text-cyan-300" />}
              >
                {positions.length === 0 ? (
                  <p className="text-sm text-white/50">No active open positions.</p>
                ) : (
                  <ul className="divide-y divide-white/10">
                    {positions.map((pos, idx) => (
                      <li
                        key={`${pos.symbol}-${idx}`}
                        className="flex items-center justify-between gap-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">{pos.symbol}</span>
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${
                                pos.side === 'LONG'
                                  ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-300'
                                  : 'border-rose-300/30 bg-rose-400/15 text-rose-300'
                              }`}
                            >
                              {pos.side}
                            </span>
                          </div>
                          <p className="text-xs text-white/50">
                            Entry: <span className="font-mono">{pos.entry}</span> · Qty:{' '}
                            <span className="font-mono">{pos.qty}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p
                              className={`font-mono font-bold ${pos.pnl >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}
                            >
                              {pos.pnl >= 0 ? '+' : ''}${pos.pnl}
                            </p>
                            <p className="text-xs text-white/50">
                              {pos.pnlPct >= 0 ? '+' : ''}
                              {pos.pnlPct}%
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleClosePosition(pos.symbol)}
                            className="glass-focus rounded-full border border-rose-300/30 bg-rose-400/15 px-3 py-1 text-xs font-medium text-rose-200 hover:bg-rose-400/25"
                          >
                            Close
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </GlassCard>
            </div>

            <div>
              <GlassCard id="order-ticket" title="Paper Order Ticket">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-white/5 p-1">
                    {(['BUY', 'SELL'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => setOrderSide(side)}
                        className={`glass-focus rounded-xl py-2 text-sm font-semibold transition ${
                          orderSide === side
                            ? side === 'BUY'
                              ? 'bg-emerald-500/80 text-white'
                              : 'bg-rose-500/80 text-white'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        {side}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Order type</label>
                    <select
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value as typeof orderType)}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
                    >
                      <option value="MARKET">Market Order</option>
                      <option value="LIMIT">Limit Order</option>
                      <option value="STOP_LOSS">Stop Loss</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Quantity</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                    />
                  </div>

                  {orderType !== 'MARKET' && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">
                        {orderType === 'LIMIT' ? 'Limit price' : 'Stop price'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder={formatPrice(currentPrice)}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/5 p-3 text-xs">
                    <div className="flex justify-between text-white/60">
                      <span>Estimated total</span>
                      <span className="font-mono font-semibold text-white">
                        ${quantity ? (parseFloat(quantity) * currentPrice).toFixed(2) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between text-white/60">
                      <span>Est. fee (0.1%)</span>
                      <span className="font-mono">
                        ${quantity ? (parseFloat(quantity) * currentPrice * 0.001).toFixed(4) : '—'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={isSubmitting}
                    className={`glass-focus inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 ${
                      orderSide === 'BUY'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-r from-rose-500 to-orange-400'
                    }`}
                  >
                    {orderSide === 'BUY' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    {isSubmitting ? 'Processing...' : `Submit ${orderType} ${orderSide}`}
                  </button>

                  <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <span>
                      Educational & paper simulation mode. Live brokerage execution is deferred post-launch.
                    </span>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      )}

      <Disclaimer compact />
    </div>
  );
}

export default TradingPage;
