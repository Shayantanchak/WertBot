# API modules

`apps/api` is one deployable made of independent NestJS modules. Each module could be
split into its own service later without a rewrite, as long as these rules hold:

| Rule                                                                                                             | Why                                                                | Enforced by                    |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------ |
| Other modules import a module **only through its `index.ts`** (e.g. `import { LedgerModule } from '../ledger'`). | The index is the module's public API; internals can change freely. | ESLint `no-restricted-imports` |
| Each module owns its own tables. No cross-module SQL joins.                                                      | A module can move to its own database/schema later.                | Code review                    |
| Request/response shapes live in `@wertbot/contracts`, validated with `ZodValidationPipe`.                        | Web and API enforce identical rules.                               | Types + tests                  |
| Money is integer minor units via `@wertbot/money`. Never floats.                                                 | No rounding drift in balances.                                     | Types + property tests         |
| Routes are private by default. Use `@Public()` only for auth and health.                                         | Secure by default.                                                 | Global `JwtAuthGuard`          |

## Where the old code goes

| Old location (move to `legacy/backend/...` first) | New home                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `api-gateway` auth, guards, rate limiter          | Already rebuilt in `auth/` + `app.module.ts`. Delete the old version once you've compared. |
| `pfm-service` ledger, CSV, categorisation         | `ledger/`                                                                                  |
| `pfm-service` card matrix / concierge             | `cards/`                                                                                   |
| `ai-service` chat router                          | `advisor/`                                                                                 |
| `ai-service` valuation tools                      | `valuation/`                                                                               |
| `banking-service` Plaid sandbox                   | `banking/`                                                                                 |
| `trading-service`                                 | Stays in `legacy/` (post-launch).                                                          |

Suggested layout inside a module (keep it flat so the ESLint boundary rule stays simple):

```
ledger/
  index.ts              ← public API
  ledger.module.ts
  ledger.controller.ts
  ledger.service.ts
  ledger.service.spec.ts
  entities/transaction.entity.ts
```
