import { useState } from 'react';
import { Download, Scale, TrendingUp } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { DISCLAIMER_TEXT, type ValuationFootballFieldData } from '@wertbot/contracts';
import { FootballFieldChart } from '../../components/charts/FootballFieldChart';
import { GlassCard } from '../../components/ui/GlassCard';
import { StatsCard } from '../../components/ui/StatsCard';
import { exportFormulaDrivenFinancialReport } from '../../utils/excel-export';

const SAMPLE_VALUATIONS: Record<string, ValuationFootballFieldData> = {
  AAPL: {
    symbol: 'AAPL',
    companyName: 'Apple Inc.',
    currentPrice: 224.5,
    currency: 'USD',
    asOfDate: new Date().toLocaleDateString(),
    ranges: [
      { methodology: '52-Week Trading Range', min: 164.08, max: 237.23, base: 200.65, color: 'bg-slate-500' },
      {
        methodology: 'DCF Intrinsic Fair Value',
        min: 210.0,
        max: 260.0,
        base: 235.0,
        color: 'bg-emerald-500',
      },
      { methodology: 'Analyst Target Price', min: 185.0, max: 275.0, base: 240.0, color: 'bg-cyan-500' },
      { methodology: 'Comps P/E (28.5x-34x)', min: 195.0, max: 245.0, base: 220.0, color: 'bg-indigo-500' },
      { methodology: 'LBO Floor (12x EBITDA)', min: 155.0, max: 190.0, base: 172.5, color: 'bg-amber-500' },
    ],
  },
  MSFT: {
    symbol: 'MSFT',
    companyName: 'Microsoft Corp.',
    currentPrice: 428.0,
    currency: 'USD',
    asOfDate: new Date().toLocaleDateString(),
    ranges: [
      { methodology: '52-Week Trading Range', min: 365.0, max: 468.0, base: 416.5, color: 'bg-slate-500' },
      {
        methodology: 'DCF Intrinsic Fair Value',
        min: 415.0,
        max: 495.0,
        base: 455.0,
        color: 'bg-emerald-500',
      },
      { methodology: 'Analyst Target Price', min: 430.0, max: 515.0, base: 472.5, color: 'bg-cyan-500' },
      { methodology: 'Comps EV/EBITDA', min: 390.0, max: 460.0, base: 425.0, color: 'bg-indigo-500' },
      { methodology: 'LBO Floor Valuation', min: 340.0, max: 395.0, base: 367.5, color: 'bg-amber-500' },
    ],
  },
};

export function ValuationPage() {
  const [symbol, setSymbol] = useState<'AAPL' | 'MSFT'>('AAPL');
  const valuation = SAMPLE_VALUATIONS[symbol];

  const handleExport = () => {
    exportFormulaDrivenFinancialReport(
      `${valuation.companyName} (${valuation.symbol}) Valuation Ranges`,
      valuation.ranges.map((r) => ({
        category: r.methodology,
        amount: r.base,
        currency: valuation.currency,
        notes: `Range ${r.min} - ${r.max}`,
      })),
      `WertBot_${valuation.symbol}_Valuation.csv`,
    );
    toast.success(`Exported formula-based ${valuation.symbol} valuation CSV`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">Multi-methodology intrinsic & relative valuation suite</p>
          <p className="text-lg font-semibold">Football-field range analysis with formula Excel export.</p>
        </div>
        <div className="flex items-center gap-3">
          {(['AAPL', 'MSFT'] as const).map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => setSymbol(sym)}
              className={`glass-focus rounded-full px-4 py-1.5 text-sm font-medium ${
                symbol === sym ? 'glass-pill text-white' : 'glass-card text-white/70 hover:text-white'
              }`}
            >
              {sym}
            </button>
          ))}
          <button
            type="button"
            onClick={handleExport}
            className="glass-focus inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white hover:brightness-110"
          >
            <Download size={15} aria-hidden="true" />
            Export Excel CSV
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatsCard
          title="Current Market Price"
          value={`$${valuation.currentPrice.toFixed(2)}`}
          hint={valuation.symbol}
          icon={TrendingUp}
          gradient="from-cyan-500 to-blue-500"
        />
        <StatsCard
          title="DCF Midpoint Fair Value"
          value={`$${valuation.ranges[1].base.toFixed(2)}`}
          change={Number(
            (((valuation.ranges[1].base - valuation.currentPrice) / valuation.currentPrice) * 100).toFixed(2),
          )}
          hint="Implied upside"
          icon={Scale}
          gradient="from-emerald-500 to-teal-400"
        />
      </div>

      <GlassCard
        id="football-field-card"
        title={`${valuation.companyName} (${valuation.symbol}) Football Field`}
      >
        <FootballFieldChart data={valuation} />
      </GlassCard>

      <p className="text-xs leading-relaxed text-white/40">{DISCLAIMER_TEXT}</p>
    </div>
  );
}

export default ValuationPage;
