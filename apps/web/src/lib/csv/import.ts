import { toMinor, type CurrencyCode } from '@wertbot/money';
import type { CsvImportRequest } from '@wertbot/contracts';

/** Which CSV column feeds which field. Banks either use one signed Amount column or Debit/Credit. */
export type ColumnMapping =
  | { date: string; description: string; mode: 'single'; amount: string; negateAmounts?: boolean }
  | { date: string; description: string; mode: 'split'; debit: string; credit: string };

/** What the wizard edits: every field optional until the user has picked them all. */
export interface MappingDraft {
  mode: 'single' | 'split';
  date?: string;
  description?: string;
  amount?: string;
  negateAmounts?: boolean;
  debit?: string;
  credit?: string;
}

/** A complete mapping, or null if the user still has columns to choose. */
export function finalizeMapping(d: MappingDraft): ColumnMapping | null {
  if (!d.date || !d.description) return null;
  if (d.mode === 'single') {
    return d.amount
      ? {
          mode: 'single',
          date: d.date,
          description: d.description,
          amount: d.amount,
          negateAmounts: d.negateAmounts,
        }
      : null;
  }
  return d.debit && d.credit
    ? { mode: 'split', date: d.date, description: d.description, debit: d.debit, credit: d.credit }
    : null;
}

export type DateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';

export interface PreviewRow {
  line: number; // 1-based line in the file, header = line 1
  occurredOn: string | null;
  description: string;
  amountMinor: number | null;
  dedupeKey: string;
  status: 'ok' | 'duplicate' | 'error';
  error?: string;
}

export interface ImportPreview {
  rows: PreviewRow[];
  ok: number;
  duplicates: number;
  errors: number;
}

const DATE_PATTERNS: Record<DateFormat, RegExp> = {
  'YYYY-MM-DD': /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/,
  'DD/MM/YYYY': /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/,
  'MM/DD/YYYY': /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/,
};

/** Returns an ISO date or null. Rejects impossible dates like 31/02/2026. */
export function parseDate(input: string, format: DateFormat): string | null {
  const m = DATE_PATTERNS[format].exec(input.trim());
  if (!m) return null;
  const [a, b, c] = [m[1], m[2], m[3]].map(Number) as [number, number, number];
  let year: number, month: number, dayOfMonth: number;
  if (format === 'YYYY-MM-DD') [year, month, dayOfMonth] = [a, b, c];
  else if (format === 'DD/MM/YYYY') [dayOfMonth, month, year] = [a, b, c];
  else [month, dayOfMonth, year] = [a, b, c];
  if (year < 100) year += 2000;

  const date = new Date(Date.UTC(year, month - 1, dayOfMonth));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== dayOfMonth
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/** Guess the date format from sample values (Indian bank exports are usually DD/MM/YYYY). */
export function detectDateFormat(samples: string[]): DateFormat {
  const values = samples.map((s) => s.trim()).filter(Boolean);
  if (values.length && values.every((v) => DATE_PATTERNS['YYYY-MM-DD'].test(v) && /^\d{4}/.test(v))) {
    return 'YYYY-MM-DD';
  }
  const firstOver12 = values.some((v) => Number(v.split(/[-/.]/)[0]) > 12);
  const secondOver12 = values.some((v) => Number(v.split(/[-/.]/)[1]) > 12);
  if (secondOver12 && !firstOver12) return 'MM/DD/YYYY';
  return 'DD/MM/YYYY';
}

/** Suggest a mapping from header names so most users just click "Next". */
export function guessMapping(headers: string[]): MappingDraft {
  const find = (...needles: string[]) =>
    headers.find((h) =>
      needles.some((n) =>
        h
          .toLowerCase()
          .replace(/[^a-z]/g, '')
          .includes(n),
      ),
    );
  // Whole words only for the short "Dr"/"Cr" headers some banks use ("Description" contains "cr").
  const exact = (...names: string[]) =>
    headers.find((h) => names.includes(h.toLowerCase().replace(/[^a-z]/g, '')));
  const debit = find('debit', 'withdrawal') ?? exact('dr');
  const credit = find('credit', 'deposit') ?? exact('cr');
  const base = {
    date: find('txndate', 'transactiondate', 'date'),
    description: find('narration', 'description', 'particulars', 'details', 'remarks'),
  };
  if (debit && credit) return { ...base, mode: 'split', debit, credit };
  return { ...base, mode: 'single', amount: find('amount') };
}

const normalise = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Same date + amount + description = same transaction, so re-importing a statement is safe. */
export function dedupeKeyOf(occurredOn: string, amountMinor: number, description: string): string {
  return `${occurredOn}|${amountMinor}|${normalise(description)}`.slice(0, 600);
}

function amountOf(row: Record<string, string>, mapping: ColumnMapping, currency: CurrencyCode): number {
  if (mapping.mode === 'single') {
    const value = toMinor(row[mapping.amount] ?? '', currency);
    return mapping.negateAmounts ? -value : value;
  }
  const debitRaw = (row[mapping.debit] ?? '').trim();
  const creditRaw = (row[mapping.credit] ?? '').trim();
  const debit = debitRaw ? Math.abs(toMinor(debitRaw, currency)) : 0;
  const credit = creditRaw ? Math.abs(toMinor(creditRaw, currency)) : 0;
  if (!debit && !credit) throw new Error('Both debit and credit are empty');
  return credit - debit;
}

/**
 * Validate every row, flag duplicates (inside the file and against what's already stored),
 * and never throw: the wizard shows row-level errors instead.
 */
export function buildPreview(
  records: Record<string, string>[],
  mapping: ColumnMapping,
  options: { currency: CurrencyCode; dateFormat: DateFormat; existingKeys?: ReadonlySet<string> },
): ImportPreview {
  const seen = new Set<string>();
  const rows = records.map((record, index): PreviewRow => {
    const line = index + 2;
    const description = (record[mapping.description] ?? '').trim();
    const occurredOn = parseDate(record[mapping.date] ?? '', options.dateFormat);

    let amountMinor: number | null = null;
    let error: string | undefined;
    try {
      amountMinor = amountOf(record, mapping, options.currency);
    } catch (e) {
      error = e instanceof Error ? e.message : 'Invalid amount';
    }
    if (!occurredOn) error ??= `Unrecognised date "${record[mapping.date] ?? ''}"`;
    if (!description) error ??= 'Missing description';

    if (error || occurredOn === null || amountMinor === null) {
      return { line, occurredOn, description, amountMinor, dedupeKey: '', status: 'error', error };
    }

    const dedupeKey = dedupeKeyOf(occurredOn, amountMinor, description);
    const duplicate = seen.has(dedupeKey) || options.existingKeys?.has(dedupeKey) === true;
    seen.add(dedupeKey);
    return { line, occurredOn, description, amountMinor, dedupeKey, status: duplicate ? 'duplicate' : 'ok' };
  });

  return {
    rows,
    ok: rows.filter((r) => r.status === 'ok').length,
    duplicates: rows.filter((r) => r.status === 'duplicate').length,
    errors: rows.filter((r) => r.status === 'error').length,
  };
}

/** The request body for POST /v1/ledger/import (only the clean rows). */
export function toImportRequest(preview: ImportPreview, currency: CurrencyCode): CsvImportRequest {
  return {
    currency,
    rows: preview.rows
      .filter((r) => r.status === 'ok')
      .map((r) => ({
        occurredOn: r.occurredOn as string,
        description: r.description.slice(0, 500),
        amountMinor: r.amountMinor as number,
        dedupeKey: r.dedupeKey,
      })),
  };
}
