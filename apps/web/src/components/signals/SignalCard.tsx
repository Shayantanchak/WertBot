import { useId, useState } from 'react';
import clsx from 'clsx';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, FlaskConical } from 'lucide-react';
import type { Signal } from '@wertbot/contracts';
import { formatNumber, formatPercent, formatRelative } from '../../lib/format';
import { Disclaimer } from '../legal/Disclaimer';

const DIRECTION = {
  long: { label: 'Bullish', icon: ArrowUpRight, tone: 'text-gain bg-gain/10' },
  short: { label: 'Bearish', icon: ArrowDownRight, tone: 'text-loss bg-loss/10' },
  flat: { label: 'Neutral', icon: ArrowRight, tone: 'text-slate-600 bg-slate-500/10 dark:text-slate-300' },
} as const;

/** A signal people can judge, not just follow: every card can explain itself. */
export function SignalCard({ signal }: { signal: Signal }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const d = DIRECTION[signal.direction];
  const { backtest } = signal.explanation;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold tracking-tight">{signal.symbol}</h3>
            <span className="text-xs text-slate-500">{signal.timeframe}</span>
            {signal.source === 'demo' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                <FlaskConical className="size-3" aria-hidden="true" /> Demo data
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-lg">{formatNumber(signal.price)}</p>
        </div>
        <span
          className={clsx(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
            d.tone,
          )}
        >
          <d.icon className="size-3.5" aria-hidden="true" />
          {d.label}
        </span>
      </header>

      <div className="mt-3">
        <div className="flex justify-between text-xs text-slate-500">
          <span>Model confidence</span>
          <span>{formatPercent(signal.confidence, undefined, 0)}</span>
        </div>
        <div
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={signal.confidence}
          aria-label="Model confidence"
        >
          <div
            className="h-full rounded-full bg-brand-500"
            style={{ width: `${signal.confidence * 100}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="mt-3 flex w-full items-center justify-between text-sm font-medium text-brand-700 hover:text-brand-600 dark:text-brand-100"
      >
        Why this signal?
        <ChevronDown
          className={clsx('size-4 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div id={panelId} className="mt-2 space-y-3 text-sm">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {signal.explanation.indicators.map((ind) => (
              <li key={ind.name} className="flex justify-between gap-3 py-1.5">
                <span className="font-medium">{ind.name}</span>
                <span className="text-right text-slate-600 dark:text-slate-300">
                  <span className="font-mono">{formatNumber(ind.value)}</span> · {ind.note}
                </span>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center dark:bg-slate-800/50">
            <div>
              <dt className="text-[11px] text-slate-500">Win rate</dt>
              <dd className="font-mono">{formatPercent(backtest.winRate, undefined, 0)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Sharpe</dt>
              <dd className="font-mono">{formatNumber(backtest.sharpe)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Trades</dt>
              <dd className="font-mono">{backtest.trades}</dd>
            </div>
          </dl>
          <p className="text-xs text-slate-500">Backtest: {backtest.period}</p>
        </div>
      )}

      <footer className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        <time className="text-xs text-slate-500" dateTime={signal.generatedAt}>
          {formatRelative(new Date(signal.generatedAt))}
        </time>
        <Disclaimer compact />
      </footer>
    </article>
  );
}
