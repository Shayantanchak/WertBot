import { useMemo, useState } from 'react';
import { PiggyBank, TrendingUp, Wallet, CreditCard, type LucideIcon } from 'lucide-react';
import { DISCLAIMER_TEXT } from '@wertbot/contracts';
import { StatsCard } from '../components/ui/StatsCard';
import { GlassTabs, type GlassTab } from '../components/ui/GlassTabs';
import { GlassCard, GlassEmpty, GlassSkeleton } from '../components/ui/GlassCard';

/* Money is always integer minor units (paise / cents). Never floats. */

export type SignalAction = 'buy' | 'sell' | 'hold' | 'watch';

export interface DashboardKpi {
  id: string;
  label: string;
  amountMinor: number;
  /** Change vs. previous period in basis points (250 = +2.50%). */
  deltaBps?: number;
  hint?: string;
  icon?: 'wallet' | 'spend' | 'savings' | 'invest';
}

export interface CategorySpend {
  id: string;
  category: string;
  spentMinor: number;
  budgetMinor?: number;
}

export interface DashboardTransaction {
  id: string;
  date: string; // ISO yyyy-mm-dd
  description: string;
  amountMinor: number; // negative = outflow
  category?: string;
}

export interface DashboardSignal {
  id: string;
  symbol: string;
  action: SignalAction;
  headline: string;
  at: string; // ISO datetime
}

export interface DashboardData {
  currency: string;
  kpis: DashboardKpi[];
  categories: CategorySpend[];
  transactions: DashboardTransaction[];
  signals: DashboardSignal[];
}

export interface DashboardPageProps {
  data?: DashboardData;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  demoMode?: boolean;
  userName?: string;
  onAddTransaction?: () => void;
}

/* ---------- formatting ---------- */

const ZERO_DECIMAL = new Set(['JPY']);
const exponentOf = (c: string) => (ZERO_DECIMAL.has(c) ? 0 : 2);

export function formatMoney(minor: number, currency: string): string {
  const exp = exponentOf(currency);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: exp,
    maximumFractionDigits: exp,
  }).format(minor / 10 ** exp);
}

const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(d);
};

const formatTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit' }).format(d);
};

const greeting = (now: Date) =>
  now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

const KPI_ICONS: Record<NonNullable<DashboardKpi['icon']>, { icon: LucideIcon; gradient: string }> = {
  wallet: { icon: Wallet, gradient: 'from-violet-500 to-fuchsia-500' },
  spend: { icon: CreditCard, gradient: 'from-rose-500 to-orange-400' },
  savings: { icon: PiggyBank, gradient: 'from-emerald-500 to-teal-400' },
  invest: { icon: TrendingUp, gradient: 'from-cyan-500 to-blue-500' },
};
const KPI_ORDER: NonNullable<DashboardKpi['icon']>[] = ['wallet', 'spend', 'savings', 'invest'];

const ACTION_STYLES: Record<SignalAction, string> = {
  buy: 'bg-emerald-400/20 text-emerald-300 border-emerald-300/30',
  sell: 'bg-rose-400/20 text-rose-300 border-rose-300/30',
  hold: 'bg-amber-400/20 text-amber-300 border-amber-300/30',
  watch: 'bg-sky-400/20 text-sky-300 border-sky-300/30',
};

/* ---------- sections ---------- */

function CategoryBars({ items, currency }: { items: CategorySpend[]; currency: string }) {
  if (items.length === 0) return <GlassEmpty message="No spending recorded this month yet." />;
  return (
    <ul className="space-y-5">
      {items.map((c) => {
        const budget = c.budgetMinor ?? 0;
        const pct = budget > 0 ? Math.min(100, Math.round((c.spentMinor / budget) * 100)) : 0;
        const over = budget > 0 && c.spentMinor > budget;
        return (
          <li key={c.id}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-white">{c.category}</span>
              <span className="tabular-nums text-white/60">
                {formatMoney(c.spentMinor, currency)}
                {budget > 0 && <> / {formatMoney(budget, currency)}</>}
              </span>
            </div>
            {budget > 0 && (
              <div
                role="progressbar"
                aria-label={`${c.category} budget used`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="h-2.5 overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className={`h-full rounded-full ${
                    over
                      ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                      : 'bg-gradient-to-r from-violet-500 to-cyan-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            {over && (
              <p className="mt-1 text-xs text-rose-300">
                Over budget by {formatMoney(c.spentMinor - budget, currency)}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function TransactionList({ items, currency }: { items: DashboardTransaction[]; currency: string }) {
  if (items.length === 0) return <GlassEmpty message="No transactions yet. Add one or import a CSV." />;
  return (
    <ul className="divide-y divide-white/10">
      {items.map((t) => (
        <li key={t.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{t.description}</p>
            <p className="text-xs text-white/50">
              {formatDate(t.date)}
              {t.category ? ` · ${t.category}` : ''}
            </p>
          </div>
          <span
            className={`shrink-0 text-sm font-semibold tabular-nums ${t.amountMinor < 0 ? 'text-white' : 'text-emerald-300'}`}
          >
            {formatMoney(t.amountMinor, currency)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function SignalList({ items }: { items: DashboardSignal[] }) {
  if (items.length === 0) return <GlassEmpty message="No signals right now. New ones appear here live." />;
  return (
    <ul className="space-y-4">
      {items.map((s) => (
        <li key={s.id} className="flex items-start gap-3">
          <span
            className={`mt-0.5 shrink-0 rounded-lg border px-2 py-0.5 text-xs font-semibold uppercase ${ACTION_STYLES[s.action]}`}
          >
            {s.action}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              {s.symbol} <span className="font-normal text-white/60">{s.headline}</span>
            </p>
            <p className="text-xs text-white/40">{formatTime(s.at)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- page ---------- */

type Tab = 'overview' | 'spending' | 'signals';
const TABS: GlassTab<Tab>[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'spending', label: 'Spending' },
  { id: 'signals', label: 'Signals' },
];

export function DashboardPage({
  data,
  isLoading = false,
  error = null,
  onRetry,
  demoMode = false,
  userName,
  onAddTransaction,
}: DashboardPageProps) {
  const [tab, setTab] = useState<Tab>('overview');
  const now = useMemo(() => new Date(), []);

  const showSpending = tab === 'overview' || tab === 'spending';
  const showSignals = tab === 'overview' || tab === 'signals';

  return (
    <div className="space-y-6">
      {demoMode && (
        <div role="status" className="glass-card rounded-2xl px-4 py-2.5 text-center text-sm text-amber-200">
          Demo mode. These numbers are sample data, not a real account.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">
            {greeting(now)}
            {userName ? `, ${userName}` : ''}
          </p>
          <p className="text-lg font-semibold">Here is how your money looks today.</p>
        </div>
        <div className="flex items-center gap-3">
          <GlassTabs tabs={TABS} value={tab} onChange={setTab} label="Dashboard sections" />
          {onAddTransaction && (
            <button
              type="button"
              onClick={onAddTransaction}
              className="glass-focus rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 hover:brightness-110"
            >
              Add transaction
            </button>
          )}
        </div>
      </div>

      {isLoading && (
        <div aria-busy="true" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <GlassSkeleton key={i} className="h-32" />
            ))}
          </div>
          <GlassSkeleton className="h-72" />
        </div>
      )}

      {!isLoading && error && (
        <div role="alert" className="glass-card rounded-3xl border-rose-300/30 p-6">
          <p className="font-medium text-rose-200">Could not load your dashboard.</p>
          <p className="mt-1 text-sm text-white/70">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="glass-focus mt-4 rounded-full bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {!isLoading && !error && !data && <GlassEmpty message="Nothing to show yet." />}

      {!isLoading && !error && data && (
        <>
          {tab === 'overview' && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {data.kpis.map((k, i) => {
                const style = KPI_ICONS[k.icon ?? KPI_ORDER[i % KPI_ORDER.length]!];
                return (
                  <StatsCard
                    key={k.id}
                    title={k.label}
                    value={formatMoney(k.amountMinor, data.currency)}
                    change={k.deltaBps !== undefined ? k.deltaBps / 100 : undefined}
                    hint={k.hint}
                    icon={style.icon}
                    gradient={style.gradient}
                  />
                );
              })}
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-3">
            {showSpending && (
              <div className={`space-y-6 ${showSignals ? 'xl:col-span-2' : 'xl:col-span-3'}`}>
                <GlassCard id="spending-heading" title="Spending by category">
                  <CategoryBars items={data.categories} currency={data.currency} />
                </GlassCard>
                <GlassCard id="transactions-heading" title="Recent transactions">
                  <TransactionList items={data.transactions} currency={data.currency} />
                </GlassCard>
              </div>
            )}
            {showSignals && (
              <div className={showSpending ? '' : 'xl:col-span-3'}>
                <GlassCard id="signals-heading" title="Market signals">
                  <SignalList items={data.signals} />
                </GlassCard>
              </div>
            )}
          </div>
        </>
      )}

      <p className="pt-2 text-xs leading-relaxed text-white/40">{DISCLAIMER_TEXT}</p>
    </div>
  );
}

export default DashboardPage;
