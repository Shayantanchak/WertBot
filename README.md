# WertBot & ApexValuation Suite

WertBot is an API-first financial engineering platform engineered for personal finance management, credit card reward intelligence, institutional stock valuation, and statistical AI market signals.

---

## 🎯 10-Day Focused Launch Plan (Deadline: Friday, October 16)

To guarantee a reliable, production-ready, fully deployed release, the product scope has been strictly frozen. We prioritize shipping a rock-solid, end-to-end product over a sprawling, half-finished microservice mesh.

### Scope for Day 10 Launch

#### ✅ IN (Shipped by Day 10)
1. **Authentication:** Sign-up & Login with JWT access and rotating refresh tokens (hashed in PostgreSQL/Redis).
2. **Spending Tracker:** Double-entry ledger in integer minor units, manual transaction entry, CSV import, MCC categorization, and monthly burn-rate calculations.
3. **Card Concierge:** Merchant MCC-to-card optimization matrix and recommendation table for maximum rewards/cashback.
4. **AI Signals:** `@wertbot/signals-service` computing RSI, MACD, Bollinger Bands, ATR, and momentum on real candle data, filtered by strict walk-forward backtest hurdle rates and streamed via WebSocket.
5. **AI Advisor Chat:** Domain financial copilot with deterministic calculations computed by code/tools rather than model hallucinations.
6. **Valuation Suite:** Interactive Valuation Football-Field range chart and dynamic spreadsheet Excel export (`=SUM`, `=AVERAGE`).
7. **Marketing & Waitlist:** Live Wix marketing landing page with waitlist capture.

#### ⏳ OUT FOR NOW (Post-Launch Roadmap / "Coming Soon")
- Cross-platform Flutter / React Native mobile apps
- Multi-currency virtual neobanking wallets & IBANs
- FIX protocol and direct brokerage execution
- Live Plaid / PSD2 bank aggregators (use Plaid Sandbox or CSV import)
- Internal gRPC inter-service communication (simplified to plain REST)
- Hardware WebAuthn / FIDO2 Passkeys (ship JWT first; add biometric passkeys in Phase 2)

---

## 🏗️ Simplified Architecture

Rather than maintaining 5 separate microservice containers, the production backend deploys as **one unified NestJS container** while keeping internal domain separation into modular NestJS modules:

```
wertbot/
├── apps/
│   ├── web/                         # React 18, Vite, TailwindCSS, Recharts
│   └── backend/
│       ├── api-gateway/             # Gateway Ingress, Auth (JWT + Refresh), Rate Limiter
│       ├── pfm-service/             # Ledger, Minor-Units Accounting, Card Concierge
│       ├── ai-service/              # Advisor Chat Router & Valuation Tools
│       ├── signals-service/         # Indicators, Walk-Forward Backtester & WS Gateway
│       ├── banking-service/         # Banking Ingress & Plaid Sandbox
│       └── trading-service/         # [Coming Soon] FIX Engine & Brokerage DMA
├── libs/
│   └── shared-types/                # Shared DTOs, Enums, Interfaces, Minor-Unit Math
├── database/
│   └── migrations/                  # PostgreSQL 16 migrations (001 to 003)
├── .github/
│   └── workflows/ci.yml             # Automated CI (Lint, Typecheck, Test, Build)
└── infra/
    └── docker/                      # Single-container production Dockerfile & compose
```

---

## 📅 Day-by-Day Execution Plan

| Day | Date | Milestone / Objective | Status |
| :---: | :---: | :--- | :---: |
| **Day 1** | **Oct 6** | **Scope Freeze:** Lock In/Out scope, line endings (`.gitattributes`), `.gitignore` secrets hardening, root dependencies, build order, add `@wertbot/signals-service`, and establish CI pipeline. | **COMPLETED** |
| **Day 2** | **Oct 7** | **Unified Backend:** Merge backend into single NestJS app, environment validation, hosted PostgreSQL, migrations 001–003, and JWT refresh token auth. | Planned |
| **Day 3** | **Oct 8** | **PFM & Ledger:** Integer minor units ledger, CSV transaction importer, category classification, and card concierge table. | Planned |
| **Day 4** | **Oct 9** | **AI Signals & Backtesting:** Real candle data feed, walk-forward statistical hurdle filtering, and real-time WebSocket streaming. | Planned |
| **Day 5** | **Oct 10** | **Web Frontend Integration:** Port responsive dashboard into `apps/web` connected to live unified REST & WebSocket API. | Planned |
| **Day 6** | **Oct 11** | **AI Advisor & Valuation:** Advisor tool-calling for deterministic numbers, dedicated Valuation Football Field page, and formula Excel export. | Planned |
| **Day 7** | **Oct 12** | **Hardening & Security:** Idempotency enforcement, helmet headers, strict CORS, rate limiting, and audit trail triggers. | Planned |
| **Day 8** | **Oct 13** | **Staging Deployment:** End-to-end container deployment, CI/CD automated push, custom domain, HTTPS, and health monitoring alerts. | Planned |
| **Day 9** | **Oct 14** | **Verification Day:** Playwright end-to-end smoke tests, load testing, database backup/restore rehearsal, and bug bash. | Buffer |
| **Day 10** | **Oct 15–16** | **Production Release:** Production launch, rollback verification, final documentation, live demo, and Wix waitlist live. | Buffer |

> **Buffer & Scope Contingency:** If timeline slips, features will be trimmed in this order: Valuation page → AI Advisor → Excel Export. Core Tracker, Card Concierge, and AI Signals are non-negotiable.

---

## 🛡️ Production Reliability Checklist

- [x] **CI Pipeline:** Green GitHub Actions pipeline on every push to `main` (Lint, Typecheck, Test, Build).
- [x] **Repository Sanitation:** No secrets in Git history; strict `.gitignore` and LF `.gitattributes`.
- [x] **AI Signals Engine:** Walk-forward backtester requiring >= 55% WinRate and >= 1.2 Sharpe ratio before symbol qualification.
- [ ] **Hosted Database:** Automated migrations running on deploy with rollback capabilities.
- [ ] **Health & Observability:** `/health` and `/ready` probes with uptime alerts.
- [ ] **Security:** Idempotency keys on state-changing routes, Rate limiting, Helmet headers, locked CORS.
- [ ] **Compliance:** Regulatory disclaimer displayed on all AI signals and valuation outputs: *"Informational purposes only. Not investment advice."*

---

## 💻 Local Development Commands

```bash
# Install dependencies across all monorepo workspaces
npm install

# Run automated tests
npm test

# Run ESLint across monorepo
npm run lint

# Run TypeScript compiler checks
npm run typecheck

# Build all libraries, backend services, and web frontend in ordered sequence
npm run build

# Start individual services in development mode
npm run dev:signals    # Starts AI Signals Service (Port 3004)
npm run dev:gateway    # Starts API Gateway (Port 3000)
npm run dev:web        # Starts React + Vite Frontend (Port 5173)
```
