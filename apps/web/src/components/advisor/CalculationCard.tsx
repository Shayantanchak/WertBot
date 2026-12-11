import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { isCurrencyCode } from '@wertbot/money';
import type { CalculationResult } from '@wertbot/contracts';
import { formatMoney, formatNumber, formatPercent } from '../../lib/format';

function formatValue(c: CalculationResult): string {
  switch (c.unit) {
    case 'currency_minor':
      return c.currency && isCurrencyCode(c.currency)
        ? formatMoney(c.value, c.currency)
        : formatNumber(c.value);
    case 'percent':
      return formatPercent(c.value);
    case 'months':
      return `${formatNumber(c.value, undefined, 1)} months`;
    default:
      return formatNumber(c.value);
  }
}

/**
 * Advisor numbers are computed by code, so we can show exactly how. The model's text sits
 * around these cards; it never invents the figures inside them.
 */
export function CalculationCard({ calc }: { calc: CalculationResult }) {
  const [showHow, setShowHow] = useState(false);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Calculator className="size-3.5" aria-hidden="true" />
        {calc.label}
      </div>
      <p className="mt-1 font-mono text-2xl font-semibold tracking-tight">{formatValue(calc)}</p>
      <button
        type="button"
        onClick={() => setShowHow((s) => !s)}
        aria-expanded={showHow}
        className="mt-2 text-xs font-medium text-brand-700 hover:underline dark:text-brand-100"
      >
        {showHow ? 'Hide calculation' : 'How was this calculated?'}
      </button>
      {showHow && (
        <div className="mt-2 space-y-2 text-xs">
          <code className="block rounded-md bg-slate-100 px-2 py-1.5 dark:bg-slate-800">{calc.formula}</code>
          <dl className="space-y-1">
            {Object.entries(calc.inputs).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-mono">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
