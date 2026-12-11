# WertBot

**A personal finance co-pilot.** Track spending to the paisa, find the best card for every
purchase, follow explainable market signals, and ask an AI advisor questions whose numbers
are calculated by code — not guessed by a model.

[Live demo](https://app.example.com) · [Try without signing up](https://app.example.com/?demo=1) ·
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

**You need:** Node 22 (`nvm use`), npm 10, Docker Desktop.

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

API docs (development only): http://localhost:3000/docs

## Scripts

| Command                            | What it does                                                    |
| ---------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                      | Builds the shared libs, then runs api, signals and web together |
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
  web/        React 18 + Vite + Tailwind v4
libs/
  contracts/  shared zod schemas (the only code apps share)
  money/      integer minor-unit money math
infra/docker/ Dockerfiles + local compose
docs/         architecture, deployment, roadmap
```

## Contributing

Branch from `main`, keep PRs small, and make sure `npm run lint && npm run typecheck && npm test`
passes. A pre-commit hook formats staged files automatically.

## License

[MIT](LICENSE)
