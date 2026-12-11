import { describe, expect, it } from 'vitest';
import {
  buildPreview,
  dedupeKeyOf,
  detectDateFormat,
  guessMapping,
  parseDate,
  toImportRequest,
} from './import';

describe('parseDate', () => {
  it('handles Indian, ISO and US formats', () => {
    expect(parseDate('29/10/2026', 'DD/MM/YYYY')).toBe('2026-10-29');
    expect(parseDate('2026-10-29', 'YYYY-MM-DD')).toBe('2026-10-29');
    expect(parseDate('10/29/2026', 'MM/DD/YYYY')).toBe('2026-10-29');
    expect(parseDate('05-01-26', 'DD/MM/YYYY')).toBe('2026-01-05');
  });

  it('rejects impossible dates', () => {
    expect(parseDate('31/02/2026', 'DD/MM/YYYY')).toBeNull();
    expect(parseDate('yesterday', 'DD/MM/YYYY')).toBeNull();
  });
});

describe('detectDateFormat / guessMapping', () => {
  it('detects formats from samples', () => {
    expect(detectDateFormat(['2026-10-01', '2026-10-29'])).toBe('YYYY-MM-DD');
    expect(detectDateFormat(['29/10/2026', '01/10/2026'])).toBe('DD/MM/YYYY');
    expect(detectDateFormat(['10/29/2026'])).toBe('MM/DD/YYYY');
  });

  it('maps a typical Indian bank statement with debit/credit columns', () => {
    expect(
      guessMapping(['Txn Date', 'Narration', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance']),
    ).toEqual({
      date: 'Txn Date',
      description: 'Narration',
      mode: 'split',
      debit: 'Withdrawal Amt.',
      credit: 'Deposit Amt.',
    });
  });
});

describe('buildPreview', () => {
  const mapping = {
    date: 'Date',
    description: 'Narration',
    mode: 'split',
    debit: 'Debit',
    credit: 'Credit',
  } as const;
  const records = [
    { Date: '01/10/2026', Narration: 'Salary', Debit: '', Credit: '85,000.00' },
    { Date: '02/10/2026', Narration: 'Swiggy', Debit: '489.00', Credit: '' },
    { Date: '02/10/2026', Narration: 'swiggy ', Debit: '489.00', Credit: '' }, // duplicate (case/space)
    { Date: '31/02/2026', Narration: 'Bad date', Debit: '10', Credit: '' },
    { Date: '03/10/2026', Narration: 'Bad amount', Debit: '12.345', Credit: '' },
  ];

  it('classifies rows as ok, duplicate or error with line numbers', () => {
    const preview = buildPreview(records, mapping, { currency: 'INR', dateFormat: 'DD/MM/YYYY' });
    expect(preview.rows.map((r) => r.status)).toEqual(['ok', 'ok', 'duplicate', 'error', 'error']);
    expect(preview.rows[0]?.amountMinor).toBe(8500000);
    expect(preview.rows[1]?.amountMinor).toBe(-48900);
    expect(preview.rows[3]?.line).toBe(5);
    expect(preview).toMatchObject({ ok: 2, duplicates: 1, errors: 2 });
  });

  it('skips rows that already exist in the ledger', () => {
    const existing = new Set([dedupeKeyOf('2026-10-01', 8500000, 'Salary')]);
    const preview = buildPreview(records, mapping, {
      currency: 'INR',
      dateFormat: 'DD/MM/YYYY',
      existingKeys: existing,
    });
    expect(preview.rows[0]?.status).toBe('duplicate');
  });

  it('builds an import request with only the clean rows', () => {
    const preview = buildPreview(records, mapping, { currency: 'INR', dateFormat: 'DD/MM/YYYY' });
    expect(toImportRequest(preview, 'INR').rows).toHaveLength(2);
  });
});
