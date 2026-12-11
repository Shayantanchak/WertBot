import type { CalculationResult, Transaction } from '@wertbot/contracts';

// Sample data for demo mode. Amounts are integer paise. All marked source: "demo".

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
};

const tx = (
  i: number,
  offset: number,
  description: string,
  amountMinor: number,
  category: string,
  mcc: string | null,
): Transaction => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  occurredOn: day(offset),
  description,
  amountMinor,
  currency: 'INR',
  category,
  merchantCategoryCode: mcc,
  source: 'demo',
  createdAt: new Date().toISOString(),
});

export const DEMO_TRANSACTIONS: Transaction[] = [
  tx(1, 1, 'Salary — Acme Pvt Ltd', 8500000, 'Income', null),
  tx(2, 2, 'Swiggy', -48900, 'Food delivery', '5814'),
  tx(3, 3, 'BigBasket', -215040, 'Groceries', '5411'),
  tx(4, 4, 'Uber', -32500, 'Transport', '4121'),
  tx(5, 5, 'Rent — October', -2200000, 'Housing', null),
  tx(6, 7, 'Amazon', -129900, 'Shopping', '5999'),
  tx(7, 9, 'Indian Oil', -300000, 'Fuel', '5541'),
  tx(8, 11, 'Netflix', -64900, 'Subscriptions', '4899'),
  tx(9, 13, 'Zomato', -56250, 'Food delivery', '5814'),
  tx(10, 16, 'Electricity — BESCOM', -184000, 'Utilities', '4900'),
];

export const DEMO_CALCULATIONS: CalculationResult[] = [
  {
    id: 'burn',
    label: 'Monthly burn rate',
    value: 3240000,
    unit: 'currency_minor',
    currency: 'INR',
    formula: 'sum(outflows over last 90 days) ÷ 3',
    inputs: { 'Outflows (90 days)': '₹97,200.00', Months: 3 },
  },
  {
    id: 'runway',
    label: 'Emergency fund runway',
    value: 4.6,
    unit: 'months',
    formula: 'savings balance ÷ monthly burn rate',
    inputs: { 'Savings balance': '₹1,49,040.00', 'Monthly burn': '₹32,400.00' },
  },
];

export const DEMO_WATCHLIST = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'NIFTY50'];
