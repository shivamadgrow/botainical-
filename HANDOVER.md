# Vanaura Delhi NCR — Multi-Vendor Nursery & Plant Marketplace Handover Guide

## 1. Architecture Overview

Vanaura Delhi NCR is a Next.js 16 (App Router) full-stack multi-vendor plant & nursery marketplace with separated inventory and financial ledgers for:
- **Own Flagship Nursery (`OWN`)**: Directly managed Chhatarpur inventory, pricing, and fulfilment.
- **Partner Nursery Network (`PARTNER`)**: Approved Delhi NCR partner nurseries managing their own isolated stock, pricing, serviceable pincodes, fulfilment workflows, and commission settlements.

---

## 2. Final Folder Structure

```text
├── prisma/
│   ├── schema.prisma                         # 38 normalized PostgreSQL models + enums
│   ├── seed.ts                               # Clearly labeled Delhi NCR development seed
│   └── migrations/
│       ├── 0001_init/migration.sql           # Full PostgreSQL DDL
│       └── 0002_inventory_constraints/       # Partial unique index & non-negative CHECKs
├── prisma.config.ts                          # Prisma 7 CLI & migration configuration
├── public/images/                            # 10 bespoke botanical product & editorial images
├── src/
│   ├── proxy.ts                              # Next.js 16 session refresh & route guard
│   ├── app/
│   │   ├── (storefront)/                     # Public pages, /cart, /checkout, /account/*, /partner-with-us*
│   │   ├── (partner)/partner/                # Partner Hub (/dashboard, /orders, /inventory, /pincodes, /settlements, /profile)
│   │   ├── (admin)/admin/                    # Central Admin Panel (overview, orders, products, inventory, partners, pincodes, commissions, promotions, settings)
│   │   ├── api/                              # Auth, Cart, Wishlist, Pincodes, Checkout, Razorpay, Partner, Admin Route Handlers
│   │   ├── sitemap.ts                        # Public XML sitemap
│   │   ├── robots.ts                         # Disallows /admin, /partner, /account, /checkout, /api
│   │   └── not-found.tsx                     # Custom 404 page
│   ├── components/
│   │   ├── ui/                               # Button, Badge, Card, Input, Select, Textarea, Modal, DataTable, StateBlocks
│   │   ├── layout/                           # SiteHeader (with Pincode modal), SiteFooter
│   │   ├── storefront/                       # StorefrontProvider, ProductCard, CatalogBrowser, ProductDetailClient, CheckoutClient
│   │   ├── account/                          # AccountShell, ProfileFormClient, AddressesClient, OrderReviewForm
│   │   ├── partner/                          # PartnerShell, PartnerRegisterForm, PartnerOrdersClient, PartnerInventoryClient, PartnerPincodesClient
│   │   └── admin/                            # AdminShell + 7 interactive admin workspace modules
│   └── lib/
│       ├── auth/                             # Supabase Auth + HMAC HTTP-only fallback, RBAC & isolation guards
│       ├── db/                               # Lazy PostgreSQL (pg) & PGlite client bootstrapper + test DB helper
│       ├── security/                         # Sliding-window rate limiter
│       ├── services/                         # Catalogue, Pincode, Inventory, Allocation, Checkout, Order, Payment, Commission, Notification, Storage, Maps, Audit
│       ├── types/                            # Shared TypeScript storefront/view types
│       ├── utils/                            # Integer-paise money arithmetic helpers
│       └── validators/                       # Zod validation schemas
├── tests/
│   ├── unit/auth-rbac.test.ts                # Session signing, RBAC, and partner/customer isolation tests
│   ├── integration/marketplace.test.ts       # Pincode, allocation, race-condition locking, Razorpay HMAC & webhooks, commissions & refunds
│   └── e2e/marketplace.spec.ts               # Playwright Desktop + Mobile end-to-end flows
├── .env.example                              # Full documented environment template
├── next.config.ts                            # Security headers, image config, Turbopack external packages
├── playwright.config.ts
└── vitest.config.ts
```

---

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
    Role ||--o{ User : assigns
    User ||--o| UserProfile : has
    User ||--o{ Address : owns
    User ||--o| Partner : operates
    User ||--o{ Order : places
    Partner ||--o{ PartnerDocument : uploads
    Partner ||--o{ PartnerServicePincode : serves
    DeliveryZone ||--o{ Pincode : groups
    Pincode ||--o{ PartnerServicePincode : covered_by
    Category ||--o{ Product : contains
    Product ||--o{ ProductImage : has
    Product ||--o{ ProductVariant : defines
    ProductVariant ||--o{ Inventory : stocked_in
    Partner ||--o{ Inventory : owns_partner_stock
    Inventory ||--o{ InventoryMovement : audits
    Order ||--o{ OrderItem : contains
    Order ||--o{ Fulfilment : split_into
    Partner ||--o{ Fulfilment : fulfils
    Fulfilment ||--o{ FulfilmentItem : packs
    Order ||--o{ OrderEvent : tracks
    Order ||--o{ Payment : paid_via
    Payment ||--o{ Refund : refunded_via
    Fulfilment ||--o| PartnerCommission : earns
    PartnerSettlement ||--o{ PartnerCommission : batches
```

---

## 4. Environment Variables (`.env.example`)

Copy `.env.example` to `.env` before running locally or deploying:
- **Database**: `DB_DRIVER` (`pglite` for local zero-install PostgreSQL, `pg` for managed Postgres), `PGLITE_DATA_DIR`, `DATABASE_URL`, `DIRECT_URL`
- **Security**: `AUTH_SESSION_SECRET`, `CSRF_SECRET`, `RESERVATION_HOLD_MINUTES`
- **Supabase**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLIC_BUCKET`, `SUPABASE_PRIVATE_BUCKET`
- **Razorpay**: `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Email & WhatsApp**: `EMAIL_PROVIDER`, `RESEND_API_KEY`, `SMTP_*`, `EMAIL_FROM`, `WHATSAPP_PROVIDER`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION`
- **Maps**: `MAPS_PROVIDER`, `GOOGLE_MAPS_API_KEY`
- **Seed Bootstrap**: `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`

---

## 5. Local Development, Migrations & Seeding

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (defaults to local PGlite PostgreSQL under `.pglite-data/`).
3. Generate Prisma Client:
   ```bash
   npm run db:generate
   ```
4. Apply migrations to an external PostgreSQL server (when `DB_DRIVER="pg"`):
   ```bash
   npx prisma migrate deploy
   ```
   *(When `DB_DRIVER="pglite"`, `ensureDbReady()` automatically applies `prisma/migrations/0001_init` and `0002_inventory_constraints`.)*
5. Seed clearly labeled Delhi NCR development data:
   ```bash
   npm run db:seed
   ```
6. Start the dev server:
   ```bash
   npm run dev
   ```

---

## 6. Production Deployment & Admin Setup

1. Provision Managed PostgreSQL (e.g., Supabase Postgres, Neon, or AWS RDS) and set `DB_DRIVER="pg"`, `DATABASE_URL`, and `DIRECT_URL`.
2. Run `npx prisma migrate deploy` during CI/CD release before starting Next.js.
3. Configure **Supabase Auth & Storage**:
   - Create buckets `marketplace-public` (public) and `partner-documents-private` (private, RLS restricted).
   - Populate `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. **Creating a Production Super Admin**:
   - Register the admin user via Supabase Auth (or seed script with strong `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` rotated immediately after login), then verify their `User` row in PostgreSQL is linked to `Role.code = 'SUPER_ADMIN'`.
   - From `/admin/settings`, a `SUPER_ADMIN` can promote/demote staff roles (`ADMIN` / `SUPER_ADMIN`).
5. **Razorpay Setup Checklist**:
   - Add `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
   - Register webhook endpoint `https://<your-domain>/api/payments/razorpay/webhook` for `payment.captured` and `payment.failed` events and copy the webhook secret to `RAZORPAY_WEBHOOK_SECRET`.
6. **Email, WhatsApp & Maps Setup Checklist**:
   - Set `EMAIL_PROVIDER="resend"` + `RESEND_API_KEY` + verified `EMAIL_FROM`.
   - Set `WHATSAPP_PROVIDER="meta"` + `WHATSAPP_PHONE_NUMBER_ID` + `WHATSAPP_ACCESS_TOKEN`.
   - Set `MAPS_PROVIDER="google"` + `GOOGLE_MAPS_API_KEY`.

---

## 7. Database Backup, Recovery & Data Retention Plan

- **Daily Automated Snapshots**: Enable Supabase Point-in-Time Recovery (PITR) or managed PostgreSQL daily snapshots with 30-day retention.
- **Logical Backups (`pg_dump`)**:
  ```bash
  pg_dump --format=custom --no-owner --dbname="$DIRECT_URL" -f "vanaura_backup_$(date +%F).dump"
  ```
- **Restore Verification**:
  ```bash
  pg_restore --clean --if-exists --no-owner --dbname="$TARGET_DATABASE_URL" vanaura_backup_YYYY-MM-DD.dump
  ```
- **Privacy & Retention**:
  - Financial & tax records (`Order`, `Payment`, `Refund`, `PartnerCommission`, `PartnerSettlement`, `AuditLog`) retained for 8 years per Indian statutory accounting rules.
  - Partner verification documents stored in private buckets with short-lived admin-only signed URLs (`300s` TTL).
  - Expired unpaid `Cart` sessions and `PENDING_PAYMENT` reservations are cleaned up and stock released safely.

---

## 8. Known Limitations & Future Improvements

- **Reservation Expiry Scheduler**: `releaseExpiredReservations` logic should be triggered on a recurring cron job (e.g., every 5 minutes via Vercel Cron / Supabase pg_cron) in production to release abandoned `PENDING_PAYMENT` holds automatically after `RESERVATION_HOLD_MINUTES`.
- **Rate Limiter Store**: Current sliding-window rate limiter in `src/lib/security/rate-limit.ts` is in-memory per Node instance; swap to Upstash Redis / PostgreSQL for multi-region horizontal scaling.
- **SMTP Transport**: `EMAIL_PROVIDER="resend"` uses the Resend HTTP API; if an SMTP server is preferred over Resend, add `nodemailer` as an `EmailAdapter` implementation.
- **Automated Partner Reallocation**: When a partner rejects a fulfilment, stock is restored and the parent order transitions to `PARTIALLY_ALLOCATED` for admin review or secondary partner assignment.
