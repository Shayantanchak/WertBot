import { useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, Copy, FileUp } from 'lucide-react';
import type { CurrencyCode } from '@wertbot/money';
import type { CsvImportRequest } from '@wertbot/contracts';
import {
  buildPreview,
  type DateFormat,
  detectDateFormat,
  finalizeMapping,
  guessMapping,
  type MappingDraft,
  toImportRequest,
} from '../../lib/csv/import';
import { formatMoney } from '../../lib/format';

type Step = 'upload' | 'map' | 'review';

interface Props {
  currency?: CurrencyCode;
  /** Dedupe keys already in the ledger, so re-uploading a statement is harmless. */
  existingKeys?: ReadonlySet<string>;
  /** POST the request to /v1/ledger/import (or store locally in demo mode). */
  onImport: (request: CsvImportRequest) => Promise<void>;
  onCancel?: () => void;
}

const MAX_BYTES = 5 * 1024 * 1024;

/** Upload → map columns (auto-guessed) → review every row → import only clean rows. */
export function CsvImportWizard({ currency = 'INR', existingKeys, onImport, onCancel }: Props) {
  const [step, setStep] = useState<Step>('upload');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<MappingDraft>({ mode: 'single' });
  const [dateFormat, setDateFormat] = useState<DateFormat>('DD/MM/YYYY');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => {
    const finalMapping = finalizeMapping(mapping);
    return finalMapping ? buildPreview(records, finalMapping, { currency, dateFormat, existingKeys }) : null;
  }, [records, mapping, currency, dateFormat, existingKeys]);

  function handleFile(file: File) {
    setError(null);
    if (file.size > MAX_BYTES) return setError('That file is over 5 MB. Export a shorter date range.');
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.trim(),
      complete: (result) => {
        const fields = (result.meta.fields ?? []).filter(Boolean);
        if (fields.length < 2 || result.data.length === 0) {
          setError('We couldn’t find any rows. Is this a CSV export with a header row?');
          return;
        }
        const guessed = guessMapping(fields);
        const dateColumn = guessed.date;
        setFileName(file.name);
        setHeaders(fields);
        setRecords(result.data);
        setMapping(guessed);
        if (dateColumn)
          setDateFormat(detectDateFormat(result.data.slice(0, 50).map((r) => r[dateColumn] ?? '')));
        setStep('map');
      },
      error: () => setError('That file couldn’t be read as CSV.'),
    });
  }

  async function confirm() {
    if (!preview) return;
    setBusy(true);
    try {
      await onImport(toImportRequest(preview, currency));
    } catch {
      setError('Import failed. Nothing was saved — please try again.');
    } finally {
      setBusy(false);
    }
  }

  const select = (label: string, value: string | undefined, onChange: (v: string) => void) => (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
      >
        <option value="">Choose a column…</option>
        {headers.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <ol className="mb-6 flex gap-2 text-xs font-medium" aria-label="Import steps">
        {(['upload', 'map', 'review'] as const).map((s, i) => (
          <li
            key={s}
            aria-current={step === s ? 'step' : undefined}
            className={clsx(
              'rounded-full px-3 py-1',
              step === s ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800',
            )}
          >
            {i + 1}. {s === 'upload' ? 'Upload' : s === 'map' ? 'Match columns' : 'Review'}
          </li>
        ))}
      </ol>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {step === 'upload' && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
          className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-300 px-6 py-10 text-center dark:border-slate-700"
        >
          <FileUp className="size-8 text-brand-600" aria-hidden="true" />
          <p className="mt-3 font-medium">Drop your bank statement CSV here</p>
          <p className="text-sm text-slate-500">
            Most Indian banks: Statement → Download → CSV/Excel (save as CSV)
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Choose file
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      )}

      {step === 'map' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-100">{fileName}</span> ·{' '}
            {records.length} rows. We pre-filled what we could — check it looks right.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {select('Date', mapping.date, (v) => setMapping({ ...mapping, date: v }))}
            {select('Description', mapping.description, (v) => setMapping({ ...mapping, description: v }))}
            <label className="block text-sm">
              <span className="font-medium">Date format</span>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as DateFormat)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (India, UK)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
              </select>
            </label>
            <fieldset className="text-sm">
              <legend className="font-medium">Amounts are in</legend>
              <div className="mt-2 flex gap-4">
                {(['single', 'split'] as const).map((mode) => (
                  <label key={mode} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="mode"
                      checked={mapping.mode === mode}
                      onChange={() => setMapping({ ...mapping, mode })}
                    />
                    {mode === 'single' ? 'One column (+/−)' : 'Debit & credit columns'}
                  </label>
                ))}
              </div>
            </fieldset>
            {mapping.mode === 'single' ? (
              select('Amount', mapping.amount, (v) => setMapping({ ...mapping, amount: v }))
            ) : (
              <>
                {select('Debit (money out)', mapping.debit, (v) => setMapping({ ...mapping, debit: v }))}
                {select('Credit (money in)', mapping.credit, (v) => setMapping({ ...mapping, credit: v }))}
              </>
            )}
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep('upload')}
              className="text-sm text-slate-500 hover:underline"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!preview}
              onClick={() => setStep('review')}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Preview import
            </button>
          </div>
        </div>
      )}

      {step === 'review' && preview && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
              <CheckCircle2 className="size-4" aria-hidden="true" /> {preview.ok} ready
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Copy className="size-4" aria-hidden="true" /> {preview.duplicates} duplicates skipped
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              <AlertTriangle className="size-4" aria-hidden="true" /> {preview.errors} need attention
            </span>
          </div>

          <div className="max-h-80 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2">Line</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.slice(0, 500).map((r) => (
                  <tr key={r.line} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3 py-1.5 text-slate-400">{r.line}</td>
                    <td className="px-3 py-1.5 font-mono">{r.occurredOn ?? '—'}</td>
                    <td className="max-w-xs truncate px-3 py-1.5">{r.description || '—'}</td>
                    <td
                      className={clsx(
                        'px-3 py-1.5 text-right font-mono',
                        r.amountMinor !== null && r.amountMinor < 0 ? 'text-loss' : 'text-gain',
                      )}
                    >
                      {r.amountMinor === null ? '—' : formatMoney(r.amountMinor, currency)}
                    </td>
                    <td className="px-3 py-1.5 text-xs">
                      {r.status === 'ok' && (
                        <span className="text-emerald-700 dark:text-emerald-300">Ready</span>
                      )}
                      {r.status === 'duplicate' && <span className="text-slate-500">Duplicate</span>}
                      {r.status === 'error' && (
                        <span className="text-amber-700 dark:text-amber-300">{r.error}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep('map')}
              className="text-sm text-slate-500 hover:underline"
            >
              Back
            </button>
            <div className="flex gap-2">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-lg px-4 py-2 text-sm hover:underline"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                disabled={busy || preview.ok === 0}
                onClick={confirm}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {busy ? 'Importing…' : `Import ${preview.ok} transactions`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
