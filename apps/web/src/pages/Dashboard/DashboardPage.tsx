import { useMemo, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { CsvImportRequest, Transaction } from '@wertbot/contracts';
import { toMinor } from '@wertbot/money';
import { DEMO_TRANSACTIONS } from '../../lib/demo/demo-data';
import { useDemoMode } from '../../lib/demo/demo-mode';
import { useSignalsSocket } from '../../lib/realtime/useSignalsSocket';
import { useAuthStore } from '../../store/useAuthStore';
import { CsvImportWizard } from '../../components/import/CsvImportWizard';
import { GlassCard } from '../../components/ui/GlassCard';
import {
  DashboardPage,
  type CategorySpend,
  type DashboardData,
  type DashboardSignal,
} from '../DashboardPage';

const CATEGORY_BUDGETS_MINOR: Record<string, number> = {
  'Food delivery': 1_500_00,
  Groceries: 4_000_00,
  Transport: 1_500_00,
  Housing: 25_000_00,
  Shopping: 3_000_00,
  Fuel: 4_000_00,
  Subscriptions: 1_500_00,
  Utilities: 2_500_00,
};

const FALLBACK_SIGNALS: DashboardSignal[] = [
  {
    id: 'sig-1',
    symbol: 'RELIANCE.NS',
    action: 'buy',
    headline: 'RSI(14) 31.4 oversold bounce · MACD bullish cross',
    at: new Date().toISOString(),
  },
  {
    id: 'sig-2',
    symbol: 'TCS.NS',
    action: 'hold',
    headline: 'Consolidating near 50-EMA support',
    at: new Date(Date.now() - 15 * 60_000).toISOString(),
  },
  {
    id: 'sig-3',
    symbol: 'HDFCBANK.NS',
    action: 'watch',
    headline: 'Approaching upper Bollinger resistance',
    at: new Date(Date.now() - 42 * 60_000).toISOString(),
  },
];

export function ConnectedDashboardPage() {
  const isDemo = useDemoMode((s) => s.isDemo);
  const user = useAuthStore((s) => s.user);
  const { signals: liveSignals } = useSignalsSocket(['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS']);

  const [transactions, setTransactions] = useState<Transaction[]>(DEMO_TRANSACTIONS);
  const [modal, setModal] = useState<'add' | 'csv' | null>(null);
  const [desc, setDesc] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState('Food delivery');

  const dashboardData: DashboardData = useMemo(() => {
    let incomeMinor = 0;
    let spendMinor = 0;
    const byCategory = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.amountMinor >= 0) {
        incomeMinor += tx.amountMinor;
      } else {
        const outflow = Math.abs(tx.amountMinor);
        spendMinor += outflow;
        const catKey = tx.category ?? 'Other';
        byCategory.set(catKey, (byCategory.get(catKey) ?? 0) + outflow);
      }
    }

    const savingsMinor = Math.max(0, incomeMinor - spendMinor);
    const categories: CategorySpend[] = Array.from(byCategory.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([cat, spentMinor]) => ({
        id: cat.toLowerCase().replace(/\s+/g, '-'),
        category: cat,
        spentMinor,
        budgetMinor: CATEGORY_BUDGETS_MINOR[cat] ?? 3_000_00,
      }));

    const mappedSignals: DashboardSignal[] =
      liveSignals.length > 0
        ? liveSignals.slice(0, 6).map((s) => ({
            id: s.id,
            symbol: s.symbol,
            action: s.direction === 'long' ? 'buy' : s.direction === 'short' ? 'sell' : 'hold',
            headline: s.explanation.indicators.map((i) => `${i.name}: ${i.value}`).join(' · '),
            at: s.generatedAt,
          }))
        : FALLBACK_SIGNALS;

    return {
      currency: 'INR',
      kpis: [
        {
          id: 'net-worth',
          label: 'Net balance',
          amountMinor: 14_904_000 + savingsMinor,
          deltaBps: 420,
          hint: 'vs last month',
          icon: 'wallet',
        },
        {
          id: 'monthly-spend',
          label: 'Monthly spending',
          amountMinor: spendMinor,
          deltaBps: -310,
          hint: 'vs budget',
          icon: 'spend',
        },
        {
          id: 'savings',
          label: 'Net cash saved',
          amountMinor: savingsMinor,
          deltaBps: 650,
          hint: 'savings rate',
          icon: 'savings',
        },
        {
          id: 'invested',
          label: 'Portfolio value',
          amountMinor: 28_450_000,
          deltaBps: 285,
          hint: '60D alpha',
          icon: 'invest',
        },
      ],
      categories,
      transactions: transactions.slice(0, 10).map((t) => ({
        id: t.id,
        date: t.occurredOn,
        description: t.description,
        amountMinor: t.amountMinor,
        category: t.category ?? undefined,
      })),
      signals: mappedSignals,
    };
  }, [transactions, liveSignals]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim() || !amountInput.trim()) return;
    try {
      const amountMinor = toMinor(amountInput.trim(), 'INR');
      const signedMinor = txType === 'expense' ? -Math.abs(amountMinor) : Math.abs(amountMinor);
      const nextTx: Transaction = {
        id: `local-${Date.now()}`,
        occurredOn: new Date().toISOString().slice(0, 10),
        description: desc.trim(),
        amountMinor: signedMinor,
        currency: 'INR',
        category: txType === 'income' ? 'Income' : category,
        merchantCategoryCode: null,
        source: isDemo ? 'demo' : 'manual',
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [nextTx, ...prev]);
      toast.success('Transaction added');
      setDesc('');
      setAmountInput('');
      setModal(null);
    } catch {
      toast.error('Enter a valid INR amount (max 2 decimals).');
    }
  };

  const handleCsvImport = async (request: CsvImportRequest) => {
    const imported: Transaction[] = request.rows.map((row, idx) => ({
      id: `csv-${Date.now()}-${idx}`,
      occurredOn: row.occurredOn,
      description: row.description,
      amountMinor: row.amountMinor,
      currency: request.currency,
      category: row.amountMinor >= 0 ? 'Income' : 'Other',
      merchantCategoryCode: null,
      source: isDemo ? 'demo' : 'csv',
      createdAt: new Date().toISOString(),
    }));
    setTransactions((prev) => [...imported, ...prev]);
    toast.success(`Imported ${imported.length} transaction(s)`);
    setModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setModal('csv')}
          className="glass-card glass-focus inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-white/80 hover:text-white"
        >
          <Upload size={14} aria-hidden="true" />
          Import CSV statement
        </button>
      </div>

      <DashboardPage
        data={dashboardData}
        demoMode={isDemo || true}
        userName={user?.fullName ?? 'Alex'}
        onAddTransaction={() => setModal('add')}
      />

      {modal === 'add' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          onMouseDown={() => setModal(null)}
        >
          <div className="w-full max-w-md" onMouseDown={(e) => e.stopPropagation()}>
            <GlassCard
              id="add-tx-modal"
              title="Add transaction"
              action={
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="glass-focus rounded-full p-1 text-white/60 hover:text-white"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              }
            >
              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {(['expense', 'income'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setTxType(kind)}
                      className={`glass-focus rounded-xl border px-3 py-2 text-sm font-semibold capitalize ${
                        txType === kind
                          ? 'glass-pill text-white'
                          : 'border-white/15 bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      {kind}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-white/60">Description</label>
                  <input
                    type="text"
                    required
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="e.g. Blue Tokai Coffee"
                    className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Amount (INR)</label>
                    <input
                      type="text"
                      required
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="450.00"
                      className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={txType === 'income'}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white"
                    >
                      {Object.keys(CATEGORY_BUDGETS_MINOR).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="glass-focus w-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 hover:brightness-110"
                >
                  Save transaction
                </button>
              </form>
            </GlassCard>
          </div>
        </div>
      )}

      {modal === 'csv' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          onMouseDown={() => setModal(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <GlassCard
              id="csv-import-modal"
              title="Import CSV Statement"
              action={
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="glass-focus rounded-full p-1 text-white/60 hover:text-white"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              }
            >
              <div className="rounded-2xl bg-slate-950/60 p-4 text-slate-100">
                <CsvImportWizard currency="INR" onImport={handleCsvImport} onCancel={() => setModal(null)} />
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}
export default ConnectedDashboardPage;
