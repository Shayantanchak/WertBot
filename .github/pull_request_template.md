## What changed

<!-- One or two sentences. Link the issue: Closes #123 -->

## How I tested it

- [ ] `npm run lint && npm run typecheck && npm test` pass locally
- [ ] Tried it in the browser (light + dark, phone width)

## Checklist

- [ ] New request/response shapes are in `libs/contracts`
- [ ] Money is in integer minor units (`@wertbot/money`)
- [ ] Schema change? Added a migration and tested `npm run db:revert`
- [ ] New env var? Added to the right `.env.example` and `src/config/env.ts`
- [ ] Signals/valuation UI shows the disclaimer
