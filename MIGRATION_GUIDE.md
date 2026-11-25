# Applying this upgrade to your repo (Day 1.5)

This zip mirrors your repo root. Some files are **new**, some **replace** yours, and a few
must be **merged** by hand because I haven't seen your versions. Your old backend code is
not deleted — it's parked in `legacy/` and moved over module by module.

Allow 2–4 hours. Commands work in Git Bash; PowerShell equivalents are given where they differ.

---

## Step 0 — Safety first

```bash
git status                      # commit or stash anything pending
git switch -c chore/restructure
```

## Step 1 — Rotate secrets (5 min)

Your real `.env` was shared outside your machine, so treat its values as leaked:

- Change the local Postgres/Redis passwords (the new compose uses `wertbot_local_only` by default).
- The old `JWT_SECRET` is retired entirely (auth is now RS256 key pairs).
- Check `.env` was never committed. This should print **nothing**:
  ```bash
  git log --all --oneline -- .env
  ```
  If it prints commits, the secret is in history: rotate everything it contained.

## Step 2 — Park the old code in `legacy/`

```bash
mkdir legacy
git mv apps/backend legacy/backend
git mv libs/shared-types legacy/shared-types
git mv libs/proto legacy/proto
git mv database legacy/database
git mv infra/docker legacy/infra-docker
git mv scripts legacy/scripts
```

`legacy/` is ignored by lint, Prettier, TypeScript, Jest and npm workspaces, so the new
structure builds while you port. Delete it when Step 9 is done.

## Step 3 — Delete what the new setup replaces

```bash
git rm eslint.config.js .env.example
git rm apps/web/eslint.config.js        # root config now covers web
rm -rf node_modules package-lock.json   # PowerShell: Remove-Item -Recurse -Force node_modules, package-lock.json
rm .env                                 # PowerShell: Remove-Item .env  (it's untracked; values go into per-app .env files)
```

Also delete if present in `apps/web`: `tailwind.config.*`, `postcss.config.*`
(Tailwind v4 needs neither), and any `tsconfig.app.json` / `tsconfig.node.json` pair from the
Vite template (replaced by the single `apps/web/tsconfig.json`; merge any custom options first).

## Step 4 — Copy the zip contents into your repo root

Unzip, open the `wertbot-upgrade/` folder, and copy **its contents** (including hidden files
like `.github`, `.husky`, `.gitignore`) into your repo root. Overwrite when asked, **except**
for the files marked MERGE below.

### File map

| Path                                                             | Action        | Notes                                                                                                                                                                            |
| ---------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                                                   | REPLACE       | New workspaces, scripts, `engines`, no runtime deps at root                                                                                                                      |
| `tsconfig.base.json`, `tsconfig.json`                            | REPLACE       | Fixed paths; ghost `ui-kit` removed                                                                                                                                              |
| `jest.config.js`                                                 | REPLACE       | No `--passWithNoTests`, no deprecated `isolatedModules`                                                                                                                          |
| `eslint.config.mjs`                                              | NEW           | Lints TypeScript + React + architecture boundaries                                                                                                                               |
| `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `.nvmrc` | NEW           |                                                                                                                                                                                  |
| `.husky/pre-commit`                                              | NEW           | Formats + lints staged files                                                                                                                                                     |
| `.gitignore`                                                     | REPLACE       | Adds `keys/`, keeps every `.env*` except `*.example` ignored                                                                                                                     |
| `.gitattributes`                                                 | KEEP YOURS    | It was already correct                                                                                                                                                           |
| `.dockerignore`                                                  | NEW           |                                                                                                                                                                                  |
| `README.md`, `LICENSE`, `SECURITY.md`, `docs/*`                  | REPLACE / NEW | Change the MIT licence if you don't want the code open source                                                                                                                    |
| `scripts/generate-jwt-keys.mjs`                                  | NEW           |                                                                                                                                                                                  |
| `.github/workflows/ci.yml`                                       | REPLACE       | Linux build, Docker builds, deploy hooks + smoke test                                                                                                                            |
| `.github/dependabot.yml`, `.github/pull_request_template.md`     | NEW           |                                                                                                                                                                                  |
| `infra/docker/*`                                                 | NEW           | One Dockerfile per backend + local compose                                                                                                                                       |
| `libs/money/**`, `libs/contracts/**`                             | NEW           |                                                                                                                                                                                  |
| `apps/api/**`                                                    | NEW           | Core API with auth already rebuilt                                                                                                                                               |
| `apps/signals/**`                                                | NEW           | Signals service shell (WebSocket, auth, demo feed)                                                                                                                               |
| `apps/web/package.json`                                          | **MERGE**     | Keep any dependency you use that's missing from mine. Mine removes `@simplewebauthn/browser` and the per-app `eslint`, adds Tailwind v4, Vitest, zod, papaparse and the two libs |
| `apps/web/tsconfig.json`                                         | **MERGE**     | Keep my `paths` and `types`; add any options you rely on                                                                                                                         |
| `apps/web/vite.config.ts`                                        | **MERGE**     | Keep my `plugins` + `resolve.alias`; keep your own proxy/settings                                                                                                                |
| `apps/web/src/**` (new folders)                                  | NEW           | `lib/`, `components/`, `app/Providers.tsx`, `styles/app.css`, `examples/`                                                                                                        |
| `apps/web/vercel.json`, `apps/web/.env.example`                  | NEW           |                                                                                                                                                                                  |

## Step 5 — Wire the web building blocks in (10 min)

In `apps/web/src/main.tsx`:

```tsx
import './styles/app.css';
import { createRoot } from 'react-dom/client';
import { applyStoredTheme } from './lib/theme/useTheme';
import { enterDemoFromUrl } from './lib/demo/demo-mode';
import { Providers } from './app/Providers';
import App from './App';

applyStoredTheme(); // before render: no flash of the wrong theme
enterDemoFromUrl(); // supports ?demo=1 links

createRoot(document.getElementById('root')!).render(
  <Providers>
    <App />
  </Providers>,
);
```

Then, in your existing web code:

- Replace imports from `@wertbot/shared-types` with `@wertbot/contracts` (move any types you
  still need from `legacy/shared-types` into `libs/contracts/src/` as zod schemas).
- Remove passkey UI that used `@simplewebauthn/browser`.
- Replace any hand-rolled axios instance with `lib/api/client.ts` and auth calls with `lib/api/auth.ts`.
- Use `src/examples/SignalsPanel.example.tsx` as the template for your signals page, then delete `examples/`.

## Step 6 — Bring your SQL migrations across (15 min)

Open `apps/api/src/database/migrations/1761700000000-LegacySql.ts` and paste the contents of
`legacy/database/migrations/001…003` into `UP_SQL` (in order), plus matching `DROP`s into `DOWN_SQL`.

**If 001–003 already create a `users` table:** decide which one wins.

- Easiest: remove the users table from the legacy SQL; the new `app.users` (with the refresh
  token table) replaces it. Any foreign keys in your SQL should then point at `app.users(id)`.
- Or keep yours: delete the `app.users` block from `1761700000100-AuthTables.ts` and change
  `@Entity({ schema: 'app', name: 'users' })` in `user.entity.ts` to match your table and columns.

## Step 7 — Install, generate keys, create env files

```bash
nvm use                      # Node 22 (Windows: nvm-windows → nvm use 22)
npm install                  # creates a fresh, cross-platform package-lock.json
npm run keys:generate        # prints three lines to paste below

cp apps/api/.env.example     apps/api/.env          # paste JWT_PRIVATE_KEY and JWT_PUBLIC_KEY
cp apps/signals/.env.example apps/signals/.env      # paste JWT_PUBLIC_KEY
cp apps/web/.env.example     apps/web/.env.local
# PowerShell: Copy-Item apps/api/.env.example apps/api/.env   (etc.)

npm run infra:up             # Postgres + Redis (waits until healthy, no more `sleep 5`)
npm run db:migrate
```

## Step 8 — Run every check once

```bash
npm run format        # one-time reformat of the whole repo (commit this separately)
npm run lint:fix
npm run lint
npm run typecheck
npm test
npm run build
npm run dev           # api :3000, signals :3001, web :5173
```

Then check by hand:

- http://localhost:3000/health → `{"status":"ok"...}` and http://localhost:3000/ready → `ready`
- http://localhost:3000/docs → Swagger, try `POST /v1/auth/register`
- Web: open with `?demo=1` → synthetic signals stream in with a "Demo data" badge

### If something fails on first run

| Symptom                                                       | Fix                                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Invalid environment configuration: • JWT_PRIVATE_KEY…`       | Paste the key lines from `npm run keys:generate` into `apps/api/.env`                       |
| `ETARGET` / a version not found during `npm install`          | `npm install <package>@latest -w apps/<app>` for that one package                           |
| ESLint errors in your existing web files                      | Run `npm run lint:fix`; fix the rest or downgrade a rule in `eslint.config.mjs` temporarily |
| Prettier check fails in CI                                    | Run `npm run format` and commit                                                             |
| `Cannot find module '@wertbot/contracts'` when running an app | Run `npm run build:libs` (the `dev` script does this for you)                               |
| Migration fails on `users` already exists                     | See Step 6                                                                                  |
| Login works but you're logged out after reload in staging     | Web and API must share a parent domain (see `docs/DEPLOYMENT.md`)                           |

## Step 9 — Port the old backend, one module at a time (Days 2–4)

| From `legacy/backend/…`                   | To                                                             | What to drop on the way                                                 |
| ----------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `api-gateway`                             | Already rebuilt: `apps/api/src/modules/auth` + `app.module.ts` | Passport, `speakeasy`, `qrcode`, `@simplewebauthn/server`, HS256 secret |
| `pfm-service` ledger                      | `apps/api/src/modules/ledger`                                  | Float amounts → `@wertbot/money`                                        |
| `pfm-service` cards                       | `apps/api/src/modules/cards`                                   |                                                                         |
| `ai-service` chat                         | `apps/api/src/modules/advisor`                                 | `@google-cloud/vertexai`, gRPC, `@nestjs/microservices`                 |
| `ai-service` valuation                    | `apps/api/src/modules/valuation`                               |                                                                         |
| `banking-service`                         | `apps/api/src/modules/banking`                                 | Stripe/neobanking (stays in legacy)                                     |
| `signals-service` indicators + backtester | `apps/signals/src/engine`                                      | Its own `main.ts`/gateway (replaced)                                    |
| `trading-service`                         | stays in `legacy/`                                             | post-launch                                                             |

After each module: `npm run lint && npm run typecheck && npm test`, commit, move on.
When all are ported: `git rm -r legacy` 🎉

## Step 10 — Push and watch CI

```bash
git add -A
git commit -m "chore: restructure into web/api/signals deployables with shared libs"
git push -u origin chore/restructure
```

Open a PR and confirm the **CI / CD** workflow is green on Linux. Deploy secrets
(`API_DEPLOY_HOOK_URL` etc.) can wait until Day 8; the deploy jobs skip themselves until then.
