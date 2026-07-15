# Digital APMC Platform Production Readiness Audit

Audit date: 2026-07-07

Verdict: Mostly functional in local testing, but not fully production ready until remaining P1/P2 items are closed.

## What Was Tested

I tested the platform from build, runtime, API, database, and frontend smoke levels using the configured local MySQL database `digital_apmc` on `localhost:3308`.

## Passed Features

| Area | Result |
| --- | --- |
| `npm install` | Passed |
| `npm run typecheck` | Passed for API and web |
| `npm run build` | Passed for API and web |
| Prisma migration status | Passed: database schema is up to date |
| Seed command | Passed after fix; seed is now repeatable |
| API dev runtime | Passed on test port `4100` |
| API health endpoint | Passed |
| Frontend dev runtime | Passed on test port `5180` |
| Frontend HTML smoke test | Passed |
| Production script | Passed after fix on test port `4101` |
| API E2E audit script | Passed: 28/28 checks |

## API E2E Test Results

The automated audit script verified:

1. API health returns `200`.
2. Invalid login payload returns `422`.
3. Wrong password returns `401`.
4. Seed Dalal login works.
5. Seed Farmer login works.
6. Seed Buyer login works.
7. Seed Super Admin login works.
8. Anonymous `/farmers` access returns `401`.
9. Farmer cannot access `/admin/users`.
10. Buyer cannot access Dalal farmer data.
11. Farmer dashboard loads own data.
12. Buyer dashboard loads own data.
13. Admin dashboard loads.
14. Market rates public endpoint returns seeded product/rate data.
15. Dalal can create farmer.
16. Dalal can create arrival.
17. Dalal can create sale.
18. Financial gross calculation passed: `50 x 20 = 1000`.
19. Commission calculation passed: `5% of 1000 = 50`.
20. Farmer payable passed: `1000 - 50 - 25 = 925`.
21. Overpayment is rejected.
22. Partial farmer payment records.
23. Farmer receipt PDF endpoint returns PDF.
24. Buyer creates order using authenticated buyer context, ignoring malicious `buyerId`.
25. Dalal accepts buyer order.
26. Gujarati voice parse endpoint responds successfully with `rawText`.
27. Refresh token rotates.
28. Logout clears session.

Summary: `28/28 passed`.

## Bugs Fixed During Audit

### P0: Soft-deleted users could still be loaded by auth repository

Fixed:

- `userRepository.findById`
- `userRepository.findByMobile`

Both now require `deletedAt: null`.

### P0: Disabled users could refresh existing sessions

Fixed refresh-token flow to require `user.status === "ACTIVE"` before issuing a new access token.

### P1: Seed command was not repeatable

Problem:

- Running `npm run seed --workspace apps/api` failed on duplicate `daily_arrivals_arrivalNumber_key`.

Fixed:

- Seed now uses `upsert` for the fixed seed arrival number.

### P1: Missing `npm run production`

Fixed:

- Added root `production` script.
- Verified it builds API/web and starts API successfully.

## Failed / Limited Coverage

1. Full browser automation was not completed because Playwright/browser tooling was not available in the project and `npm exec playwright` did not complete in this environment.
2. Frontend was smoke-tested by dev server and HTML response, but not full click-by-click browser testing.
3. Large-scale performance data was not loaded for `1000 farmers`, `10000 arrivals`, and `100000 sales`.
4. WhatsApp external Meta delivery was not tested because real credentials/provider access were not configured.
5. Disabled-user refresh behavior was fixed statically and build-verified, but no admin deactivate API exists in the tested flow to automate that exact runtime scenario.

## Security Issues

### Fixed P0

- Soft-deleted user auth bypass risk.
- Disabled-user refresh-token continuation risk.

### Remaining P1

1. WhatsApp webhook receive endpoint does not show Meta signature verification.
2. Refresh tokens are returned in JSON responses; acceptable for API clients, but browser deployment should strongly consider secure HttpOnly cookies.
3. No committed security regression test suite exists for IDOR, role bypass, and token lifecycle.

## Financial Issues

Passed:

- Commission calculation.
- Expense deduction.
- Farmer payable calculation.
- Overpayment rejection.
- Partial payment recording.

Remaining P1:

- Duplicate payment idempotency is not implemented. A repeated client submit can create another valid payment if outstanding balance remains.
- Financial tests should be committed as automated regression tests.

## Performance Issues

1. Web production JS bundle is `718.97 kB`, above Vite's 500 kB warning threshold.
2. No load test was run for large mandi-scale data.
3. Dashboard/report aggregate queries need performance testing with production-like data.

## Production Checklist

| Item | Status |
| --- | --- |
| Environment variables | Passed locally |
| `.env.example` present | Passed |
| MySQL connection | Passed |
| Prisma migrations | Passed |
| Seed data | Passed after fix |
| Build | Passed |
| TypeScript | Passed |
| API runtime | Passed |
| Frontend runtime | Passed smoke test |
| Production script | Passed after fix |
| CORS configured | Passed |
| Rate limiting configured | Passed |
| Helmet security headers | Passed |
| Password not returned in tested auth responses | Passed |
| PDF receipt endpoint | Passed |
| Browser automation | Not completed |
| Error monitoring | Not configured/found |
| Load testing | Not completed |

## Recommended Fix Priority

### P0: Must Fix Before Users

No remaining P0 found after this audit pass.

### P1: Important

1. Add committed automated API integration tests for the 28 tested checks.
2. Add Playwright browser tests for login, role routing, mobile screens, voice confirmation, and buyer order flow.
3. Add WhatsApp Meta webhook signature verification.
4. Add payment idempotency protection.
5. Add security regression tests for IDOR and role bypass.
6. Add error monitoring configuration for production.

### P2: Improvement

1. Split frontend bundle with dynamic imports/manual chunks.
2. Add large dataset load testing.
3. Add database query performance dashboards.
4. Add UI tests for tablet/mobile visual states.

## Final Launch Recommendation

Do not launch to real APMC users until P1 security/test items are completed. The core local product flow is working now: auth, RBAC, farmer, arrival, sale, payment, receipt, buyer order, market rate, voice parse, migrations, seed, build, and production start all passed.
