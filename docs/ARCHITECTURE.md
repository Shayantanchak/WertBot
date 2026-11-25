# Architecture

## Deployables

| Deployable     | Responsibility                                            | Scales on                          | Can sleep?                           |
| -------------- | --------------------------------------------------------- | ---------------------------------- | ------------------------------------ |
| `apps/web`     | UI. Static files on a CDN.                                | CDN                                | n/a                                  |
| `apps/api`     | Auth, ledger, cards, advisor, valuation, banking sandbox. | Requests                           | Yes (cold start is acceptable)       |
| `apps/signals` | Indicators, walk-forward backtests, realtime feed.        | Open WebSocket connections and CPU | **No** — needs an always-on instance |

Why three and not one or five: the signals service has a different runtime profile
(long-lived connections, scheduled CPU work, must stay awake) from the request/response API.
Everything else shares a lifecycle, so it stays in one API process as separate modules.

## Decoupling rules

1. **Contracts first.** Every HTTP body, response and WebSocket message is a zod schema in
   `libs/contracts`. The API validates input with `ZodValidationPipe`; the web parses responses
   with the same schema. If one side drifts, it fails loudly at the boundary.
2. **No app imports another app.** Shared code goes in `libs/*`. Enforced by ESLint.
3. **Libraries stay framework-free.** `libs/*` may not import Nest, React or TypeORM.
4. **Asymmetric auth.** The API signs access tokens with an RS256 _private_ key. Signals (and
   any future service) verifies with the _public_ key only, so a compromise of signals cannot
   mint tokens. Algorithms are pinned to RS256 on verify.
5. **Each service owns its data.** API tables live in the `app` schema. Signals has no access
   to them. If signals later needs storage, it gets its own `signals` schema or database.
6. **Modules talk through their public index.** Inside the API, `modules/ledger` is used via
   `modules/ledger/index.ts` only. Enforced by ESLint.
7. **Async between services, when needed: Redis.** Streams or pub/sub — not Kafka, not gRPC —
   until there is a measured reason.

## Request flow

```mermaid
sequenceDiagram
  participant B as Browser (web)
  participant A as api
  participant S as signals
  B->>A: POST /v1/auth/login
  A-->>B: { accessToken } + httpOnly refresh cookie (path /v1/auth)
  B->>A: GET /v1/... (Authorization: Bearer)
  B->>S: WebSocket /signals (auth.token = accessToken)
  S-->>B: signals:new (validated Signal)
  Note over B,A: On 401, web calls POST /v1/auth/refresh once and retries.<br/>Refresh tokens rotate; reuse of an old one revokes the whole session family.
```

## Security defaults

- All API routes require a token unless marked `@Public()` (auth and health only).
- Helmet headers, CORS locked to `WEB_ORIGINS`, rate limiting (stricter on login/register),
  Redis-backed so limits hold across instances.
- Refresh token: 256-bit random, only its SHA-256 hash is stored, httpOnly + SameSite=Lax cookie.
- Access token: memory only on the client (never localStorage).
- Env validated at boot; production refuses `http://` or localhost origins.
- Logs carry a request ID and redact `Authorization`, cookies and `Set-Cookie`.
- Errors share one shape (`ApiError`) and never leak internals on 5xx.

## Money

Integer minor units everywhere (`amountMinor: 12345` = ₹123.45). Parsing rejects extra
precision instead of rounding. Splits use the largest-remainder method so totals always add up.
Property tests in `libs/money` check these invariants on thousands of random inputs.
