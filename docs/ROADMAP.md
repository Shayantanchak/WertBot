# Roadmap

The original plan ended Friday 16 October. Day 1 was completed; the dates below restart from
29 October and assume roughly a full working day per step. **If you're building part-time,
plan two calendar days per step** — a realistic date beats a missed one.

| Day | Date (adjust) | Goal                                                                                                             |   Status    |
| :-: | ------------- | ---------------------------------------------------------------------------------------------------------------- | :---------: |
|  1  | 6 Oct         | Scope freeze, repo hygiene, CI started                                                                           |   ✅ Done   |
| 1.5 | 29–30 Oct     | Apply the restructure: 3 deployables, libs, lint/TS fixes, new lockfile, RS256 auth, env validation              | In progress |
|  2  | 31 Oct        | Hosted Postgres (Neon) + Redis (Upstash); paste legacy SQL into the LegacySql migration; auth working end to end |             |
|  3  | 1 Nov         | Ledger module, CSV import endpoint (wizard already built), categories, card concierge                            |             |
|  4  | 2 Nov         | Market-data provider, port indicators + walk-forward backtest into `apps/signals/src/engine`                     |             |
|  5  | 3 Nov         | Connect the UI: Providers, demo mode, onboarding checklist, signals page, ledger page                            |             |
|  6  | 4 Nov         | Advisor with tool calls (`CalculationResult`), valuation page, Excel export                                      |             |
|  7  | 5 Nov         | Hardening: idempotency keys on POSTs, audit-log triggers, Sentry in web                                          |             |
|  8  | 6 Nov         | Staging on custom subdomains, deploy hooks + health smoke test in CI, uptime alerts                              |             |
|  9  | 7 Nov         | Playwright smoke tests, load test, backup-restore drill, bug bash                                                |   Buffer    |
| 10  | 8–9 Nov       | Production release, rollback rehearsal, demo video, Wix waitlist live                                            |   Buffer    |

If you fall behind, cut in this order: valuation page → AI advisor → Excel export.
Tracker, cards and signals stay.

## After launch ("Coming soon")

Mobile apps · Passkeys (WebAuthn) · Bank aggregation (India: RBI Account Aggregator;
elsewhere: Plaid production) · Multi-currency wallets · Brokerage execution.
