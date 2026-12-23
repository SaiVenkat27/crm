# Shop Manager — MVP Specification

Status: agreed (grilling session, 2026-12-23). Target: MVP in ~1 week.

## 1. Product

An offline-capable, phone-first web app for small Indian retail businesses: inventory, billing, customer and supplier credit, expenses and salaries, profit, and sales insights shown visually.

- **First customer:** one clothing retail shop, a single location.
- **Later:** general/retail stores, many businesses on a subscription model.
- **Locale:** India, INR, GST. UI in English only, but every string goes through i18n so other languages can be added later.

## 2. Users and roles

| Role | Can | Cannot |
|---|---|---|
| Owner | Everything | — |
| Staff | Bill, accept payments, give credit within limits, give discounts up to an owner-set %, do exchanges, add stock/purchases | See cost price, profit, salaries or reports; cash refunds; override credit limits |

- The owner logs in with an **email OTP/magic link** for the MVP (phone OTP in phase 2).
- The owner adds staff. Staff switch users on a shared device with a **4-digit PIN**.
- An **activity log** records every action with the user, time and device.

## 3. Architecture

- **Client:** React + TypeScript + Vite PWA, Tailwind + shadcn/ui, Apache ECharts. Android Chrome first; also iPhone and desktop.
- **Data/sync:** PowerSync (local SQLite on the device, full offline use) ↔ Supabase Postgres (Mumbai region).
- **Auth/storage:** Supabase Auth and Storage (photos of purchase bills).
- **Hosting:** Cloudflare Pages for the frontend. Free tiers to start.
- **Multi-tenancy from day one:** every row has `business_id`, enforced by row-level security (RLS). The MVP UI assumes one business.
- **Monetisation hooks:** each `business` has a `plan`, and features check feature flags. No payment collection in the MVP.
  - Working tiers: **Free** (billing, inventory, credit, limited items/staff) · **Pro** (expenses, salary, profit, reports, suggestions, more staff) · **Premium** (forecasting, automated WhatsApp, multiple branches).
- **Multi-branch ready:** stock is keyed by `location_id`; the MVP has one location and no branch UI.

### Ledger principle

Stock, customer balances, supplier balances and cash are **append-only ledgers**. Current values are sums of the entries. Offline devices therefore never overwrite each other, and there is a full audit trail. Stock may go negative after offline sales on two devices at once; the owner is shown a flag to fix it.

## 4. Functional requirements (MVP)

### 4.1 Catalogue and inventory
- Product → Variants (attributes such as size and colour) → stock per variant per location. A simple item is a product with a single variant.
- Units: pcs, kg, metre.
- Fields: name, code, category, HSN, GST rule, sale price (tax-inclusive), cost (weighted average, calculated).
- **Size × colour grid** creates all variants of a product in one go.
- **CSV/Excel import** with a downloadable template.
- Stock adjustments (damage, loss, count correction) are ledger entries with a reason.
- Barcodes: data field only in the MVP (labels and scanning in phase 2).

### 4.2 Billing (POS), works offline
- Find items by name or code; add variants and quantities.
- Discounts per line or per bill. Staff are capped at the owner-set %.
- GST: item-level rate, prices tax-inclusive, the clothing price-slab rule (5% / 12% by unit price), HSN on the invoice, CGST/SGST split. Supports regular, composition and unregistered businesses.
- Payment: cash, UPI, card, credit (udhaar), and **split payments**. Only the method is recorded; there is no payment gateway.
- Credit sale over the customer's limit: a **warning**, which only the owner can override.
- Bill output: PDF/image, **share on WhatsApp** (prefilled link), and browser print.
- **Returns and exchanges:** stock goes back automatically. Staff can exchange; only the owner can refund cash.
- **Manual end-of-day entry:** quantity sold per item for days the app wasn't used for billing. These sales are flagged `no_timestamp` and left out of time-of-day analytics.

### 4.3 Customer credit (receivables)
- Customer profile, credit limit, and a ledger of credit sales, payments and returns.
- Optional **shop-wide cap on total receivables**, shown on the dashboard.
- Payment reminders shared through WhatsApp.

### 4.4 Supplier credit (payables) and purchases
- A purchase bill (supplier, variants, qty, cost, amount paid now vs. on credit, photo of the paper bill) increases stock, updates the weighted average cost, and adds to the payables ledger.
- Supplier payments are recorded against the payables ledger.
- A **cap on total payables** and a **monthly purchase budget**. Both give a warning when a purchase is recorded.

### 4.5 Expenses and salaries
- Categories: Rent, Electricity, Salaries, Transport/Freight, Packaging, Maintenance, Misc, plus custom ones.
- Recurring expenses (e.g. monthly rent).
- Employees: monthly salary, advances and deductions, salary-due reminders. No attendance tracking.

### 4.6 Profit
- Gross profit = net sales − cost of goods sold (weighted average cost at the time of sale).
- Net profit = gross profit − operating expenses − salaries, for a chosen period.

### 4.7 Dashboard (owner home screen)
1. Today: sales, profit, number of bills, cash / UPI / card / credit split
2. Money position: receivables vs. cap, payables vs. cap, this month's expenses and purchases vs. budget
3. Alerts: low stock, dead stock, customers over their limit, supplier dues, salary due, negative stock
4. 30-day sales trend, with the same period last year when available
5. Top 5 and bottom 5 items by profit this month

### 4.8 Reports and insights
- Sales trend (day / week / month), per-item and per-category trends
- **Hour × weekday heatmap** (which items sell when)
- Category mix; margin per item
- Rule-based suggestions: dead stock (no sale in N days → consider a discount), reorder (low stock with a recent sales rate), best/worst margin items

### 4.9 Data
- One-tap **Excel export** of items, sales, credit, purchases and expenses.
- A **demo dataset** (~6 months for a clothing shop: hourly and weekday patterns, a festival spike, udhaar customers, expenses), used for development, sales demos and a "try with sample data" mode.

## 5. Out of scope for the MVP (phase 2+)
Phone OTP (needs DLT registration and MSG91) · barcode labels and camera scanning · Bluetooth thermal printing · festival/season comparisons · cash-flow forecast check · Razorpay subscriptions and self-serve sign-up for many businesses · Hindi and other languages · native wrapper (Capacitor) · demand forecasting (premium) · automated WhatsApp Business API reminders · attendance · GSTR return exports · multi-branch UI.

## 6. Quality
- The money and stock logic is written test-first: stock ledger, weighted average cost, GST, credit and payable limits, profit.
- One end-to-end smoke test of offline billing followed by sync.
- If the week runs short, the first things to slip are the manual end-of-day entry and recurring expenses.

## 7. Build plan
1. Scaffold: Vite + React + TS PWA, Tailwind/shadcn, ESLint, Vitest, Playwright, i18n setup.
2. Domain core (pure TS, test-first): ledgers, weighted average cost, GST engine, limit checks, profit.
3. Supabase schema + RLS (`business_id`, `plan`), PowerSync sync rules, auth, staff PIN, activity log.
4. Catalogue: products, variants, grid entry, CSV import, stock adjustments.
5. Billing: cart, discounts, GST invoice, split payments, credit with override, WhatsApp/PDF share, returns and exchanges.
6. Customers and suppliers: ledgers, payments, purchases with photos, caps and budget warnings.
7. Expenses and salaries.
8. Demo data generator.
9. Dashboard, reports, rule-based alerts and suggestions.
10. Excel export, manual end-of-day entry, offline e2e test, deploy to Cloudflare Pages + Supabase Mumbai.
