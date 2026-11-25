# Deployment

Check each provider's current free-tier limits before you commit. Free web services
usually sleep when idle, which breaks a realtime feed, so plan for **one small always-on
instance for `signals`**.

## Target setup

| Piece          | Suggested host                         | Notes                                                          |
| -------------- | -------------------------------------- | -------------------------------------------------------------- |
| `apps/web`     | Vercel or Cloudflare Pages             | `apps/web/vercel.json` is ready. Root directory: `apps/web`.   |
| `apps/api`     | Render / Fly.io / Railway (Docker)     | `infra/docker/api.Dockerfile`, health check path `/ready`      |
| `apps/signals` | Same host, separate service, always on | `infra/docker/signals.Dockerfile`, health check path `/health` |
| Postgres       | Neon or Supabase                       | Set `DATABASE_SSL=verify-full`                                 |
| Redis          | Upstash                                | Use the `rediss://` URL                                        |
| DNS + HTTPS    | Cloudflare                             |                                                                |

## Domains (important for login)

Put web and API on **subdomains of one domain you own**:

```
app.yourdomain.com     → web
api.yourdomain.com     → api
signals.yourdomain.com → signals
```

The refresh cookie is `SameSite=Lax`. It works because those hosts are _same-site_. If the web
runs on `*.vercel.app` and the API on `*.onrender.com`, browsers (Safari especially) will block
the cookie and users get logged out on every reload. Use custom domains for staging too.

## Environment variables

Set these in each host's secret manager. Never commit them.

**api:** `NODE_ENV=production`, `WEB_ORIGINS=https://app.yourdomain.com`, `DATABASE_URL`,
`DATABASE_SSL=verify-full`, `REDIS_URL`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `GEMINI_API_KEY`,
`SENTRY_DSN`. Optional: everything else in `apps/api/.env.example`.

**signals:** `NODE_ENV=production`, `WEB_ORIGINS`, `JWT_PUBLIC_KEY`, `DEMO_FEED`,
`ALLOW_ANONYMOUS_DEMO`, `MARKET_DATA_*`, `SENTRY_DSN`.

**web (build-time, public):** `VITE_API_URL=https://api.yourdomain.com`,
`VITE_SIGNALS_URL=https://signals.yourdomain.com`, `VITE_ENABLE_DEMO=true`.

Generate a **separate** key pair for production: `npm run keys:generate -- --force` on a trusted
machine, paste the values into the host, then delete `keys/`.

## CI/CD

`.github/workflows/ci.yml` runs on every push and PR:

1. Format, lint, typecheck, unit tests and a full build on Linux.
2. Builds the Docker image for each backend that changed.
3. On `main`: calls the host's deploy hook for each changed backend, then polls `/health`
   for up to 10 minutes. Web deploys through the Vercel/Cloudflare Git integration.

Repository secrets to add: `API_DEPLOY_HOOK_URL`, `API_HEALTH_URL`, `SIGNALS_DEPLOY_HOOK_URL`,
`SIGNALS_HEALTH_URL`. Until they exist, the deploy jobs skip themselves.

## Migrations

The API container runs pending migrations before starting (`RUN_MIGRATIONS_ON_START=true`).
If your host offers a pre-deploy command, set that to `node dist/database/run-migrations.js`
and `RUN_MIGRATIONS_ON_START=false` instead (safer with more than one instance).

Write migrations that are backwards-compatible with the previous release (add columns
nullable first, backfill, then tighten) so a rollback of the code never needs a rollback of
the schema.

## Rollback (practise this once before launch)

1. **Code:** redeploy the previous successful deploy from the host dashboard (Render: "Rollback",
   Fly: `fly releases` then `fly deploy --image <previous>`), or `git revert` the commit and push.
2. **Schema (rare):** `npm run db:revert` against the target database undoes the most recent migration.
3. **Web:** Vercel → Deployments → previous → "Promote to Production".

## Backups

Neon and Supabase keep point-in-time history on paid plans; free tiers are limited. Add a daily
`pg_dump` (GitHub Actions cron to private storage) and **restore it once into a scratch database**
to prove it works.

## Monitoring

- Uptime checks on `https://api.yourdomain.com/health` and `https://signals.yourdomain.com/health`
  with alerts to your phone (UptimeRobot, Better Stack, etc.).
- Sentry for errors in both backends (`SENTRY_DSN`); add `@sentry/react` to web when ready.
- Logs are structured JSON with `X-Request-Id`; ask users for the ID shown in error messages.

## Launch checklist

- [ ] CI green on `main`; deploys are automatic
- [ ] Migrations run on deploy; `db:revert` tested
- [ ] All secrets in host secret managers; anything that was ever in a committed or shared `.env` rotated
- [ ] `/health` + `/ready` monitored with alerts
- [ ] Sentry receiving errors; logs searchable by request ID
- [ ] Daily backup exists and one restore has been done
- [ ] Rate limits, CORS locked to your domain, Helmet on (default in this repo)
- [ ] Smoke test passes against staging before production
- [ ] One-click rollback rehearsed
- [ ] Terms, Privacy and Risk Disclosure pages live; every signal/valuation shows the disclaimer
- [ ] SEBI research-analyst rules checked before publishing buy/sell calls publicly
- [ ] Gemini spend cap set in Google's console
