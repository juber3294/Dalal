# Digital APMC Architecture

## Product Shape

The platform is built around the dalal ledger and expands outward:

1. Farmers register produce arrivals and track sale/payment status.
2. Dalals manage arrivals, auctions, expenses, invoices, and farmer payouts.
3. Buyers publish recurring requirements and receive invoices/delivery updates.
4. WhatsApp stores every inbound/outbound message and routes farmer-friendly intents.
5. Market rates create the historical data foundation for prediction modules.

## Backend Layers

- `controllers`: HTTP request/response mapping only.
- `services`: business rules, calculations, transactions, audit events.
- `repositories`: Prisma data access and query composition.
- `validators`: Zod schemas for input contracts.
- `middlewares`: auth, RBAC, error handling, request context, rate limiting.
- `utils`: shared helpers such as money math, tokens, async wrappers.

## Security

- JWT access and refresh tokens.
- Password hashing with bcrypt.
- Role-based route guards.
- Zod validation before service calls.
- Helmet, CORS allowlist, rate limiting, Prisma parameterization.
- Audit logs for sensitive mutations.

## AI Readiness

Quality detection and demand prediction should consume existing `Product`, `DailyArrival`, `Sale`, `MarketRate`, and `BuyerOrder` histories. The schema keeps image assessment results and market observations separate from transactional sale records so future ML pipelines can evolve without rewriting operational ledgers.

## Implementation Roadmap

1. Auth, RBAC, tenant-aware dalal profiles.
2. Farmer, buyer, product, and market-rate CRUD.
3. Arrival-to-auction-to-sale workflow with payment ledger.
4. Invoice/receipt PDF generation.
5. WhatsApp Business webhook and broadcast jobs.
6. Analytics, AI quality checks, and price/demand prediction.
