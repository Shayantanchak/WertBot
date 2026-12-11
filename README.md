# WertBot

**A personal finance co-pilot.** Track spending to the paisa, find the best card for every
purchase, follow explainable market signals, and ask an AI advisor questions whose numbers
are calculated by code, not guessed by a model.

[Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Roadmap](docs/ROADMAP.md)

<!-- Add a screenshot or 20-second GIF here: ![WertBot dashboard](docs/assets/dashboard.png) -->

---

## Features

|                      |                                                                                                                                                                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Spending tracker** | Manual entry and a CSV import wizard (auto-detects columns and date formats, flags duplicates and bad rows). Categories and monthly burn rate. All money stored as integer minor units.                  |
| **Card concierge**   | Merchant category (MCC) → the card that earns the most on it.                                                                                                                                            |
| **Market signals**   | RSI, MACD, Bollinger Bands, ATR and momentum on real candles. A symbol only goes live after it beats the baseline in a walk-forward backtest. Every signal explains itself. Streams live over WebSocket. |
| **AI advisor**       | Chat that calls tools for every figure and shows how each was calculated.                                                                                                                                |
| **Valuation**        | Football-field range chart and a formula-based Excel export.                                                                                                                                             |
| **Glass UI**         | Frosted-glass interface with a liquid sidebar, floating tabs and a mobile bottom bar. Dashboard, Wallet, Trading, Advisor, Valuation, Settings and Login pages share one design system.                  |
| **Demo mode**        | The whole app with sample data, no account needed.                                                                                                                                                       |

> Informational purposes only. Not investment advice.

## Architecture

Three independently deployable parts that share code only through `libs/*`:

```mermaid
flowchart LR
  W[apps/web<br/>React + Vite<br/>Vercel / Cloudflare Pages] -- HTTPS REST --> A[apps/api<br/>NestJS<br/>auth · ledger · cards · advisor · valuation]
  W -- WebSocket --> S[apps/signals<br/>NestJS + socket.io<br/>indicators · backtests]
  A --> P[(Postgres<br/>Neon / Supabase)]
  A --> R[(Redis<br/>Upstash)]
  A -. signs RS256 JWT .-> W
  S -. verifies with public key .-> W
```

- `libs/contracts`: zod schemas for every request, response and WebSocket message.
- `libs/money`: integer minor-unit arithmetic with property tests.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the rules that keep these decoupled.

## Quick start

**You need:** Node 22 (`nvm use`), npm 10, Docker Desktop (only for the full stack).

### Just the web app (fastest)

No database or API needed. The demo mode uses sample data.

```bash
npm install
npm run dev:web           # http://localhost:5173/?demo=1
```

To open it on your phone (same Wi-Fi): `npm run dev -w apps/web -- --host`

### Full stack

```bash
npm install
npm run infra:up          # Postgres + Redis in Docker
npm run keys:generate     # prints JWT keys to paste into the .env files below

cp apps/api/.env.example     apps/api/.env       # paste JWT_PRIVATE_KEY + JWT_PUBLIC_KEY
cp apps/signals/.env.example apps/signals/.env   # paste JWT_PUBLIC_KEY
cp apps/web/.env.example     apps/web/.env.local

npm run db:migrate
npm run dev               # api :3000 · signals :3001 · web :5173
```

On Windows PowerShell use `Copy-Item` instead of `cp`.

API docs (development only): http://localhost:3000/docs

## Scripts

| Command                            | What it does                                                    |
| ---------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                      | Builds the shared libs, then runs api, signals and web together |
| `npm run dev:web`                  | Runs only the web app                                           |
| `npm run lint` / `lint:fix`        | ESLint (TypeScript + React + architecture boundaries)           |
| `npm run typecheck`                | `tsc --noEmit` in every workspace                               |
| `npm test`                         | Jest (libs, api, signals) + Vitest (web)                        |
| `npm run build`                    | Libs → api → signals → web                                      |
| `npm run format`                   | Prettier                                                        |
| `npm run db:migrate` / `db:revert` | Apply / roll back one migration                                 |
| `npm run db:reset`                 | Wipe local DB and re-run migrations                             |
| `npm run infra:up` / `infra:down`  | Local Postgres + Redis                                          |

## Project structure

```
apps/
  api/        NestJS REST API (one deployable, many modules)
  signals/    NestJS + socket.io signals service (separate deployable)
  web/        React 18 + Vite + Tailwind v4 + framer-motion (glass UI)
    src/
      components/layout/   AppShell: liquid sidebar, top bar, mobile nav
      components/ui/       GlassCard, GlassTabs, StatsCard
      pages/               Dashboard, Wallet, Trading, Chat, Valuation, Settings, Auth
      styles/              app.css (Tailwind) + glass.css (design system)
libs/
  contracts/  shared zod schemas (the only code apps share)
  money/      integer minor-unit money math
infra/docker/ Dockerfiles + local compose
docs/         architecture, deployment, roadmap
legacy/       old backend, parked until each module is ported
```

## Continuous integration

Every pull request runs lint, type checks, tests and build, plus Docker builds for the api and
signals services. Deploy jobs stay skipped until deploy secrets are configured.
The `main` branch is protected: changes go in through a pull request with passing checks.

## Contributing

Branch from `main`, keep PRs small, and make sure `npm run lint && npm run typecheck && npm test`
passes. A pre-commit hook formats staged files automatically.

```bash
git switch -c feat/my-change
# ...edit, then:
git add -A && git commit -m "feat(web): describe the change"
git push -u origin feat/my-change     # then open a pull request on GitHub
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
(`feat`, `fix`, `chore`, `docs`).

## Security

Never commit `.env` files or keys. See [SECURITY.md](SECURITY.md) for how to report a vulnerability.

## License

[MIT](LICENSE)
