import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Globe,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { api } from '../../lib/api/client';
import { GlassCard } from '../../components/ui/GlassCard';
import { GlassTabs, type GlassTab } from '../../components/ui/GlassTabs';
import { StatsCard } from '../../components/ui/StatsCard';

interface WalletItem {
  currency: string;
  flag: string;
  balance: number;
  reserved: number;
  rate: number;
}

interface TransferItem {
  id: string | number;
  type: 'sent' | 'received' | 'convert';
  name: string;
  amount: number;
  currency: string;
  date: string;
  flag: string;
}

const INITIAL_WALLETS: WalletItem[] = [
  { currency: 'USD', flag: '🇺🇸', balance: 12450.0, reserved: 500, rate: 1.0 },
  { currency: 'EUR', flag: '🇪🇺', balance: 4820.5, reserved: 0, rate: 0.9186 },
  { currency: 'GBP', flag: '🇬🇧', balance: 2100.0, reserved: 0, rate: 0.7834 },
  { currency: 'INR', flag: '🇮🇳', balance: 185000, reserved: 0, rate: 83.425 },
  { currency: 'BTC', flag: '₿', balance: 0.5, reserved: 0, rate: 67240 },
  { currency: 'ETH', flag: 'Ξ', balance: 3.2, reserved: 0, rate: 3520 },
];

const INITIAL_TRANSFERS: TransferItem[] = [
  {
    id: 1,
    type: 'sent',
    name: 'Alice Johnson',
    amount: 500,
    currency: 'USD',
    date: 'Today, 3:12 PM',
    flag: '🇺🇸',
  },
  {
    id: 2,
    type: 'received',
    name: 'Bob Smith',
    amount: 1200,
    currency: 'GBP',
    date: 'Yesterday',
    flag: '🇬🇧',
  },
  { id: 3, type: 'sent', name: 'Priya Nair', amount: 50000, currency: 'INR', date: 'Jul 15', flag: '🇮🇳' },
  {
    id: 4,
    type: 'received',
    name: 'Crypto Rewards',
    amount: 0.01,
    currency: 'BTC',
    date: 'Jul 14',
    flag: '₿',
  },
];

type WalletFilter = 'all' | 'fiat' | 'crypto';
const WALLET_TABS: GlassTab<WalletFilter>[] = [
  { id: 'all', label: 'All Wallets' },
  { id: 'fiat', label: 'Fiat' },
  { id: 'crypto', label: 'Crypto' },
];

export function WalletPage() {
  const [wallets, setWallets] = useState<WalletItem[]>(INITIAL_WALLETS);
  const [transfers, setTransfers] = useState<TransferItem[]>(INITIAL_TRANSFERS);
  const [filter, setFilter] = useState<WalletFilter>('all');
  const [activeModal, setActiveModal] = useState<'send' | 'deposit' | 'convert' | null>(null);

  const [sendRecipient, setSendRecipient] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendCurrency, setSendCurrency] = useState('USD');

  const [depositAmount, setDepositAmount] = useState('');
  const [depositCurrency, setDepositCurrency] = useState('USD');
  const [depositMethod, setDepositMethod] = useState('Card');

  const [convertFrom, setConvertFrom] = useState('USD');
  const [convertTo, setConvertTo] = useState('EUR');
  const [convertAmount, setConvertAmount] = useState('');

  const isCryptoCurrency = (c: string) => c === 'BTC' || c === 'ETH';

  const toUsd = (w: WalletItem) => (isCryptoCurrency(w.currency) ? w.balance * w.rate : w.balance / w.rate);
  const totalUSD = wallets.reduce((sum, w) => sum + toUsd(w), 0);
  const fiatUSD = wallets.filter((w) => !isCryptoCurrency(w.currency)).reduce((sum, w) => sum + toUsd(w), 0);
  const cryptoUSD = wallets.filter((w) => isCryptoCurrency(w.currency)).reduce((sum, w) => sum + toUsd(w), 0);

  const visibleWallets = wallets.filter((w) => {
    if (filter === 'fiat') return !isCryptoCurrency(w.currency);
    if (filter === 'crypto') return isCryptoCurrency(w.currency);
    return true;
  });

  const handleSendMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(sendAmount);
    if (!sendRecipient.trim() || Number.isNaN(amountNum) || amountNum <= 0) return;

    const sourceWallet = wallets.find((w) => w.currency === sendCurrency);
    if (!sourceWallet || sourceWallet.balance < amountNum) {
      toast.error(`Insufficient ${sendCurrency} balance`);
      return;
    }

    try {
      await api.post('/wallet/transfer', {
        recipientName: sendRecipient,
        amount: amountNum,
        currency: sendCurrency,
      });
    } catch {
      /* fallback in local/demo mode */
    }

    setWallets((prev) =>
      prev.map((w) => (w.currency === sendCurrency ? { ...w, balance: w.balance - amountNum } : w)),
    );
    setTransfers((prev) => [
      {
        id: Date.now(),
        type: 'sent',
        name: sendRecipient.trim(),
        amount: amountNum,
        currency: sendCurrency,
        date: 'Just now',
        flag: sourceWallet.flag,
      },
      ...prev,
    ]);

    toast.success(`Sent ${sendCurrency} ${amountNum.toLocaleString()} to ${sendRecipient.trim()}`);
    setActiveModal(null);
    setSendRecipient('');
    setSendAmount('');
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(depositAmount);
    if (Number.isNaN(amountNum) || amountNum <= 0) return;

    try {
      await api.post('/wallet/deposit', { currency: depositCurrency, amount: amountNum });
    } catch {
      /* fallback in local/demo mode */
    }

    const targetWallet = wallets.find((w) => w.currency === depositCurrency);
    setWallets((prev) =>
      prev.map((w) => (w.currency === depositCurrency ? { ...w, balance: w.balance + amountNum } : w)),
    );
    setTransfers((prev) => [
      {
        id: Date.now(),
        type: 'received',
        name: `Deposit (${depositMethod})`,
        amount: amountNum,
        currency: depositCurrency,
        date: 'Just now',
        flag: targetWallet?.flag ?? '🌐',
      },
      ...prev,
    ]);

    toast.success(`Added ${depositCurrency} ${amountNum.toLocaleString()} via ${depositMethod}`);
    setActiveModal(null);
    setDepositAmount('');
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(convertAmount);
    if (Number.isNaN(amountNum) || amountNum <= 0 || convertFrom === convertTo) return;

    const fromW = wallets.find((w) => w.currency === convertFrom);
    const toW = wallets.find((w) => w.currency === convertTo);
    if (!fromW || !toW || fromW.balance < amountNum) {
      toast.error(`Insufficient ${convertFrom} balance`);
      return;
    }

    const fromUSD = isCryptoCurrency(fromW.currency) ? amountNum * fromW.rate : amountNum / fromW.rate;
    const convertedValue = isCryptoCurrency(toW.currency) ? fromUSD / toW.rate : fromUSD * toW.rate;

    setWallets((prev) =>
      prev.map((w) => {
        if (w.currency === convertFrom) return { ...w, balance: w.balance - amountNum };
        if (w.currency === convertTo) return { ...w, balance: w.balance + convertedValue };
        return w;
      }),
    );

    setTransfers((prev) => [
      {
        id: Date.now(),
        type: 'convert',
        name: `FX Convert (${convertFrom} → ${convertTo})`,
        amount: Number(convertedValue.toFixed(4)),
        currency: convertTo,
        date: 'Just now',
        flag: toW.flag,
      },
      ...prev,
    ]);

    toast.success(`Converted ${convertFrom} ${amountNum} to ${convertTo} ${convertedValue.toFixed(4)}`);
    setActiveModal(null);
    setConvertAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">Multi-currency liquidity & cross-border rails</p>
          <p className="text-lg font-semibold">Manage fiat and digital asset balances.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <GlassTabs tabs={WALLET_TABS} value={filter} onChange={setFilter} label="Wallet filter" />
          <button
            type="button"
            onClick={() => setActiveModal('deposit')}
            className="glass-card glass-focus inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
          >
            <Plus size={16} aria-hidden="true" />
            Add funds
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('send')}
            className="glass-focus inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 hover:brightness-110"
          >
            <Send size={15} aria-hidden="true" />
            Send money
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatsCard
          title="Total Portfolio Value"
          value={`$${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          change={3.42}
          hint={`${wallets.length} currencies`}
          icon={Globe}
          gradient="from-violet-500 to-fuchsia-500"
        />
        <StatsCard
          title="Fiat Liquidity"
          value={`$${fiatUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          hint="USD · EUR · GBP · INR"
          icon={WalletIcon}
          gradient="from-emerald-500 to-teal-400"
        />
        <StatsCard
          title="Digital Assets"
          value={`$${cryptoUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          change={2.15}
          hint="BTC · ETH"
          icon={Coins}
          gradient="from-cyan-500 to-blue-500"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <GlassCard
            id="wallets-grid"
            title="Active currency balances"
            action={
              <button
                type="button"
                onClick={() => setActiveModal('convert')}
                className="glass-focus inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <RefreshCw size={13} aria-hidden="true" />
                Convert FX
              </button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {visibleWallets.map((w) => {
                const usdValue = toUsd(w);
                const isCrypto = isCryptoCurrency(w.currency);
                return (
                  <div
                    key={w.currency}
                    className="rounded-2xl border border-white/15 bg-white/5 p-4 transition hover:bg-white/10"
                  >
                    <div className="mb-3 flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{w.flag}</span>
                        <div>
                          <div className="font-mono text-sm font-bold text-white">{w.currency}</div>
                          <div className="text-xs text-white/50">{isCrypto ? 'Crypto' : 'Fiat Wallet'}</div>
                        </div>
                      </div>
                      {w.reserved > 0 && (
                        <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                          Reserved
                        </span>
                      )}
                    </div>

                    <div className="font-mono text-xl font-bold text-white">
                      {isCrypto
                        ? `${w.balance} ${w.currency}`
                        : new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: w.currency,
                            maximumFractionDigits: 2,
                          }).format(w.balance)}
                    </div>
                    <div className="mt-0.5 text-xs text-white/50">
                      ≈ ${usdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSendCurrency(w.currency);
                          setActiveModal('send');
                        }}
                        className="glass-focus inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-medium text-white/80 hover:bg-white/15 hover:text-white"
                      >
                        <ArrowUpRight size={12} /> Send
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositCurrency(w.currency);
                          setActiveModal('deposit');
                        }}
                        className="glass-focus inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-medium text-white/80 hover:bg-white/15 hover:text-white"
                      >
                        <ArrowDownLeft size={12} /> Deposit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConvertFrom(w.currency);
                          setActiveModal('convert');
                        }}
                        className="glass-focus inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-medium text-white/80 hover:bg-white/15 hover:text-white"
                      >
                        <RefreshCw size={12} /> Swap
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>

        <div className="space-y-6">
          <GlassCard id="wallet-activity" title="Transaction activity">
            <ul className="divide-y divide-white/10">
              {transfers.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      t.type === 'received'
                        ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-300'
                        : t.type === 'convert'
                          ? 'border-cyan-300/30 bg-cyan-400/15 text-cyan-300'
                          : 'border-rose-300/30 bg-rose-400/15 text-rose-300'
                    }`}
                  >
                    {t.type === 'received' ? (
                      <ArrowDownLeft size={16} />
                    ) : t.type === 'convert' ? (
                      <RefreshCw size={15} />
                    ) : (
                      <ArrowUpRight size={16} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{t.name}</p>
                    <p className="text-xs text-white/50">{t.date}</p>
                  </div>
                  <div
                    className={`shrink-0 font-mono text-sm font-semibold ${
                      t.type === 'received'
                        ? 'text-emerald-300'
                        : t.type === 'convert'
                          ? 'text-cyan-300'
                          : 'text-white'
                    }`}
                  >
                    {t.type === 'received' ? '+' : t.type === 'sent' ? '-' : ''}
                    {t.flag} {t.amount} {t.currency}
                  </div>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard id="fx-spot-rates" title="Live FX spot rates">
            <ul className="divide-y divide-white/10">
              {wallets
                .filter((w) => !isCryptoCurrency(w.currency) && w.currency !== 'USD')
                .map((w) => (
                  <li key={w.currency} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="flex items-center gap-2 font-mono text-white/80">
                      <span>{w.flag}</span>
                      USD/{w.currency}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {w.rate.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                    </span>
                  </li>
                ))}
            </ul>
          </GlassCard>
        </div>
      </div>

      {/* Modals */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          onMouseDown={() => setActiveModal(null)}
        >
          <div className="w-full max-w-md" onMouseDown={(e) => e.stopPropagation()}>
            <GlassCard
              id="wallet-modal"
              title={
                activeModal === 'send'
                  ? 'Send Cross-Border Transfer'
                  : activeModal === 'deposit'
                    ? 'Add Funds to Wallet'
                    : 'Convert Currency (FX Spot)'
              }
              action={
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="glass-focus rounded-full p-1 text-white/60 hover:text-white"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              }
            >
              {activeModal === 'send' && (
                <form onSubmit={handleSendMoney} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">
                      Recipient Name / UPI / IBAN
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alice Johnson or user@okicici"
                      value={sendRecipient}
                      onChange={(e) => setSendRecipient(e.target.value)}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="mb-1 block text-xs font-medium text-white/60">Amount</label>
                      <input
                        type="number"
                        step="any"
                        required
                        placeholder="0.00"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">Currency</label>
                      <select
                        value={sendCurrency}
                        onChange={(e) => setSendCurrency(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2.5 text-sm text-white"
                      >
                        {wallets.map((w) => (
                          <option key={w.currency} value={w.currency}>
                            {w.flag} {w.currency}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
                    <ShieldCheck size={15} />
                    <span>Zero transfer fees · Instant settlement rail</span>
                  </div>
                  <button
                    type="submit"
                    className="glass-focus w-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                  >
                    Confirm transfer
                  </button>
                </form>
              )}

              {activeModal === 'deposit' && (
                <form onSubmit={handleDeposit} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Payment method</label>
                    <select
                      value={depositMethod}
                      onChange={(e) => setDepositMethod(e.target.value)}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
                    >
                      <option value="Card">Debit / Credit Card</option>
                      <option value="UPI">UPI / NetBanking (India)</option>
                      <option value="Wire">Bank Wire (ACH / SEPA)</option>
                      <option value="Crypto">Crypto Deposit (BTC / ETH)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="mb-1 block text-xs font-medium text-white/60">Deposit amount</label>
                      <input
                        type="number"
                        step="any"
                        required
                        placeholder="0.00"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">Wallet</label>
                      <select
                        value={depositCurrency}
                        onChange={(e) => setDepositCurrency(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2.5 text-sm text-white"
                      >
                        {wallets.map((w) => (
                          <option key={w.currency} value={w.currency}>
                            {w.flag} {w.currency}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="glass-focus w-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                  >
                    Top up balance
                  </button>
                </form>
              )}

              {activeModal === 'convert' && (
                <form onSubmit={handleConvert} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">From</label>
                      <select
                        value={convertFrom}
                        onChange={(e) => setConvertFrom(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white"
                      >
                        {wallets.map((w) => (
                          <option key={w.currency} value={w.currency}>
                            {w.flag} {w.currency}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">To</label>
                      <select
                        value={convertTo}
                        onChange={(e) => setConvertTo(e.target.value)}
                        className="glass-focus w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white"
                      >
                        {wallets.map((w) => (
                          <option key={w.currency} value={w.currency}>
                            {w.flag} {w.currency}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-white/60">Amount to convert</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={convertAmount}
                      onChange={(e) => setConvertAmount(e.target.value)}
                      className="glass-focus w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40"
                    />
                  </div>
                  <button
                    type="submit"
                    className="glass-focus w-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                  >
                    Execute FX swap
                  </button>
                </form>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}

export default WalletPage;
