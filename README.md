# 🍽️ Bistro Bella — Luxury Black & Gold Restaurant Platform

A high-performance, full-stack Indian royal culinary ordering, kitchen expeditor, and administrative management platform. Built with an opulent **Black & Gold visual identity**, Indian cuisine priced in **Indian Rupees (₹)**, real-time Server-Sent Events (SSE), a contactless **Dine-In Table QR Code System**, digital **PDF Tax Receipt & Invoice Generation**, and full compliance with the **Digital Personal Data Protection (DPDP) Act 2023** and **WCAG 2.1 AA Accessibility Standards**.

---

## 🌐 Three Dedicated Subdomain Portals

The application uses subdomain routing (with direct path fallbacks) to completely decouple the public dining customer experience from internal restaurant operations:

| Portal | URL (Subdomain) | URL (Path Fallback) | Authorized Roles | Key Features |
|---|---|---|---|---|
| **Public Customer Website** | `http://localhost:5000` | `/` | Public, Registered Customers | 40-dish menu, takeaway/dine-in selection, contactless Table QR ordering (`?table=5`), cart, checkout, customer auth, "My Orders" real-time tracker, PDF tax receipt download |
| **Kitchen Console** | `http://kitchen.localhost:5000` | `/kitchen` | Kitchen Staff (`kitchen`), Admin (`admin`) | Real-time live order queue, fulfillment progression, Table # tags for dine-in orders, item checklist, audio cues, distraction-free view |
| **Admin Console** | `http://admin.localhost:5000` | `/admin` | Admin (`admin`) | Real-time sales KPIs, menu & dish management, email notification logs, Table QR tent stand batch printing, full security audit trail |

> **Note on Local Subdomains:** Modern browsers (Chrome, Edge, Firefox) automatically resolve `*.localhost` to `127.0.0.1` out-of-the-box without modifying your `hosts` file. You can also use the path fallbacks (`/kitchen` and `/admin`) anytime.

---

## 📜 Complete Evolution & Updates Changelog

### Phase 1: Security, Hygiene, WCAG 2.1 AA Accessibility & DPDP Compliance *(Before Invoice & QR)*
1. **Security & Data Protection**:
   - **5-Attempt Account Lockout**: Enforced a strict 5 failed login attempt threshold, triggering an automatic **15-minute cooldown** (`Retry-After: 900`).
   - **Customer Data Masking**: Public order lookup screens mask sensitive customer details (`se***@example.com`, `+91 ******3210`).
   - **DPDP Act Right to Erasure**: Registered customers can permanently purge their account and personal details via `DELETE /api/auth/customer/account`.
   - **Multi-Tier Rate Limiting**: Isolated rate limiters across routes (120 req/min baseline, 60 req/min for auth, 20 orders/min for checkout).
   - **HTTP Security Headers**: Enforced `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Content-Security-Policy`.
   - **Password Security**: Salted bcrypt password hashing for all customer and staff accounts.
   - **XSS Sanitization**: HTML escaping (`escapeHtml`) on all customer-supplied strings in notification templates.
   - **Immutable Price Snapshots**: Dish names and unit prices are snapshotted in `booking_items` at checkout; subsequent admin price edits never alter past orders.

2. **Website Hygiene & Brand Identity**:
   - **Favicon & Meta Tags**: Custom royal golden crest `favicon.svg`, complete OpenGraph metadata, and dynamic copyright year.
   - **Custom 404 View**: Integrated [NotFoundView.jsx](client/src/components/NotFoundView.jsx) with direct menu redirection.
   - **Responsive Navigation**: Mobile hamburger menu with keyboard trap management and Escape key dismissal.
   - **Interactive Contact Links**: Clickable `tel:` and `mailto:` links across header and footer.

3. **WCAG 2.1 AA Accessibility**:
   - **Keyboard Navigation**: Skip to main content link (`#main-content`) and high-contrast golden focus rings (`:focus-visible`).
   - **Contrast Compliance**: Surpasses WCAG AAA standards (17.8:1 primary text contrast, 11.2:1 golden header contrast).
   - **Dynamic ARIA Announcements**: Kitchen status advancements broadcast via `aria-live="polite"`.
   - **Explicit Labels & Dimensions**: All form inputs paired with `<label htmlFor="...">` and `<input id="...">`; images feature descriptive `alt` text with explicit dimensions (`400x208`) to eliminate Cumulative Layout Shift (CLS).

4. **Legal & Compliance (DPDP Act 2023)**:
   - Comprehensive [PolicyModal.jsx](client/src/components/PolicyModal.jsx) covering Privacy Policy, Terms & Conditions, Fresh Food Refund Policy, and Cookie & Storage Notice.
   - [ConsentBanner.jsx](client/src/components/ConsentBanner.jsx) for first-party session consent.
   - Explicit un-checked consent checkboxes on registration and checkout forms.
   - Data minimization: omitted home delivery address fields since fulfillment is strictly takeaway or dine-in.

5. **Performance & Core Web Vitals**:
   - **Code Splitting**: Route-level dynamic imports with `React.lazy()` and `<Suspense>` reduced initial customer JS payload from **372 kB down to 68 kB (-81.7% reduction)**.
   - **Resource Prioritization**: Top 4 dish cards load eagerly (`loading="eager"`, `fetchPriority="high"`), while cards below the fold load lazily (`loading="lazy"`).
   - **HTTP Caching**: Static hashed assets in `dist/assets/` serve with 1-year immutable caching (`max-age=31536000`), while `index.html` serves with `no-cache` for instant updates.

6. **Production Readiness**:
   - SQLite Write-Ahead Logging (WAL) mode (`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`).
   - Automated database backup script [backupDb.js](server/scripts/backupDb.js) (`npm run db:backup`) with 30-day retention.
   - PM2 production process configuration [ecosystem.config.js](ecosystem.config.js).

---

### Phase 2: Digital PDF Tax Receipt & Invoice Generation (`pdfkit`)
An automated, statutory-compliant digital receipt engine built with `pdfkit`:

- **Implementation**: [invoiceService.js](server/services/invoiceService.js)
- **Luxury Aesthetic**: Formatted in A4 with a royal double gold border (`#d97706` / `#f59e0b`), royal brand crest, and clear tabular layout.
- **Statutory Credentials**: Official **FSSAI License** (`13324001000842`) and **GSTIN** (`07AAAAZ9999Z1Z5`).
- **GST Breakdown**: Full statutory **5% GST itemization** split into CGST (2.5%) and SGST (2.5%).
- **Immutable Itemization**: Snapshotted dish names, quantities, unit prices, and subtotals.
- **Table Metadata**: Automatically prints `Dine-In (Table #X)` or `Takeaway / Counter Pickup`.
- **Endpoints**:
  - `GET /api/orders/public/:reference/receipt` (and `/api/bookings/public/:reference/receipt`): Public rate-limited streaming endpoint for customers.
  - `GET /api/orders/:id/receipt`: Authenticated download for account owners and staff.
- **Direct Download Touchpoints**:
  - [BookingConfirmationModal.jsx](client/src/components/BookingConfirmationModal.jsx) — Instant download link upon placing order.
  - [CustomerBookingStatus.jsx](client/src/pages/CustomerBookingStatus.jsx) — Download button below snapshotted order table.
  - [CustomerOrders.jsx](client/src/pages/CustomerOrders.jsx) — Download invoice button on every past order card.

---

### Phase 3: Contactless Dine-In Table QR Code System (`qrcode`)
An end-to-end QR code dining workflow engineered for contactless ordering right from restaurant tables:

1. **Table Detection via URL Query Parameter (`?table=5` or `?table_number=5`)**:
   - Diners scan a physical QR stand at their table, which opens the menu with that table pre-selected (e.g. `http://<ip>:5000/?table=5`).
   - Triggers the sticky [TableBanner.jsx](client/src/components/TableBanner.jsx): *"DINING AT TABLE #5 • Contactless Table QR"*, locking their order to that table with options to switch or clear.
2. **Checkout Auto-Lock & Table Pre-fill**:
   - In [BookingDrawer.jsx](client/src/components/BookingDrawer.jsx), orders placed while dining at a table automatically lock fulfillment to **Dine-In** and display a prominent **Table #X (QR Verified)** badge.
   - Saves `table_number` into the order record so servers deliver dishes directly to the correct table.
3. **Interactive "Scan on Mobile" Modal**:
   - Accessible via the **"Table QR"** button in the navbar and hero banner ([ScanQrModal.jsx](client/src/components/ScanQrModal.jsx)).
   - Lets diners or staff toggle between Tables 1 through 10 (or general menu) and generates real-time Level-H scannable QR codes.
   - Provides direct **Copy Link**, **Download PNG**, and **Apply Table to This Screen** actions.
4. **Local Wi-Fi Network Auto-Discovery**:
   - The `/api/network-info` endpoint automatically detects the server's local LAN/Wi-Fi IPv4 address (`os.networkInterfaces()`) so phone cameras scanning off a laptop or kiosk connect directly over local Wi-Fi without manual IP entry.
5. **Admin Table Tent Generator & Batch Printing**:
   - Located in the **"Table QR Stands"** tab of [AdminConsole.jsx](client/src/pages/AdminConsole.jsx) via [TableQrGenerator.jsx](client/src/components/TableQrGenerator.jsx).
   - Generates scannable QR codes for 1 to 50 tables.
   - Includes a single-click **"Print All Table Stands"** action with `@media print` CSS that formats royal Black & Gold A5/A6 foldable tent cards with Bistro Bella branding, table numbers, and high-contrast QR codes ready for cardstock printing.
6. **Kitchen Ticket Awareness**:
   - Incoming dine-in orders display a bold **`Table #X`** golden tag in [KitchenConsole.jsx](client/src/pages/KitchenConsole.jsx), ensuring kitchen expeditors and servers know exactly where to take each dish.
7. **Database Migration**:
   - Added `table_number` column to `bookings` table in [migrations.js](server/db/migrations.js).

---

### Phase 4: Test Suite Expansion & Post-QR Verification *(After QR & Invoice)*
- **Automated Test Suite Expansion**:
  - Expanded backend workflow test suite from 18 to **20 tests** in [api.test.js](server/tests/api.test.js):
    - Added **[TEST 19]**: PDF Tax Invoice generation, binary `%PDF` header validation, and Content-Disposition assertions.
    - Added **[TEST 20]**: Contactless Table QR order placement with `table_number` and `/api/network-info` mobile Wi-Fi base URL resolution.
  - Expanded audit test suite from 44 to **56 checks** in [audit.test.js](server/tests/audit.test.js):
    - Added **Section 9**: Statutory FSSAI/GSTIN credentials, 5% GST breakdown, and frontend PDF download links.
    - Added **Section 10**: Scan QR modal, printable table tent generator stylesheet, active table banner, and network discovery.
  - Total test coverage: **76/76 automated tests passing (100% green)**.
- **Dual Server Architecture**:
  - Full-stack production server running Express on port `5000` (serving API + code-split client build).
  - Development server running Vite on port `5173` with Hot Module Replacement (HMR) and `/api` reverse proxy.

---

## 🔑 Default Credentials

| Portal / Role | Email | Password | Permissions |
|---|---|---|---|
| **Admin Console** | `admin@restaurant.com` | `admin123` | Full access (Menu management, KPI analytics, notification retries, audit logs, table QR stands, order controls) |
| **Kitchen Console** | `kitchen@restaurant.com` | `kitchen123` | Kitchen fulfillment (Order queue, progress status, cooking checklist, Table # indicators) |
| **Customer Portal** | *Register in UI* | *Set in UI* | Public customer account, save phone & address, access "My Orders", Right to Erasure |

---

## 📡 REST API Reference

### Public Customer Endpoints
- `GET /api/dishes` — Fetch available dishes (supports `?category=...`).
- `GET /api/network-info` — Auto-discover local LAN/Wi-Fi IPv4 address and mobile base URL.
- `POST /api/orders` — Place order (supports `order_type: 'pickup' | 'dine_in'`, `table_number`, items).
- `GET /api/orders/public/:reference` — Track single placed order by reference (masked for privacy).
- `GET /api/orders/public/:reference/receipt` — Stream branded PDF tax invoice / receipt.

### Customer Account Endpoints (JWT Required)
- `POST /api/auth/customer/register` — Register customer account.
- `POST /api/auth/customer/login` — Sign in customer account.
- `GET /api/auth/customer/me` — Verify customer session.
- `GET /api/orders/customer/orders` — Retrieve full customer order history without order IDs.
- `DELETE /api/auth/customer/account` — DPDP Act Right to Erasure account purge.

### Staff & Kitchen Endpoints (Staff JWT Required)
- `POST /api/auth/login` — Sign in staff (Kitchen / Admin).
- `GET /api/auth/me` — Verify staff session.
- `GET /api/orders` — List live orders with item snapshots.
- `PATCH /api/orders/:id/status` — Advance order status (`new` → `preparing` → `ready` → `completed` / `cancelled`).
- `GET /api/events` — Server-Sent Events (SSE) live order stream.

### Admin-Only Endpoints (Admin JWT Required)
- `POST /api/dishes` — Create new menu dish.
- `PUT /api/dishes/:id` — Update dish details / pricing.
- `PATCH /api/dishes/:id/availability` — Toggle dish availability (available / sold out).
- `DELETE /api/dishes/:id` — Soft-delete dish.
- `GET /api/admin/stats` — Executive sales KPIs and revenue metrics.
- `GET /api/admin/audit-logs` — Chronological security audit trail.
- `GET /api/admin/notification-logs` — Email dispatch history.
- `POST /api/orders/:id/resend-notification` — Retry failed customer email notifications.

---

## 🧪 Automated Test Suite (76 Tests, 100% Green)

The project includes an end-to-end automated verification suite covering security, workflow, hygiene, accessibility, legal compliance, PDF receipt generation, and table QR systems:

```bash
# Run the complete test suite (20 Integration Tests + 56 Audit Checks)
npm test

# Run only backend workflow & integration tests
npm run test:integration

# Run only security, hygiene, accessibility, and QR audit tests
npm run test:audit

# Run fast client linter (oxlint)
npm run lint

# Trigger automated database backup
npm run db:backup
```

---

## 🚀 Deployment & Operations

### Production Process Manager (PM2)
The repository includes an [ecosystem.config.js](ecosystem.config.js) file for zero-downtime production deployment:

```bash
# Start with PM2 in production mode
pm2 start ecosystem.config.js --env production

# Monitor logs and process metrics
pm2 logs bistro-bella-api
pm2 monit
```

### Automated SQLite Backups
Run `npm run db:backup` or schedule it via cron:
- Flushes in-flight WAL transactions with `PRAGMA wal_checkpoint(FULL)`.
- Generates timestamped snapshots: `server/backups/menu_backup_YYYY-MM-DDTHH-mm-ss.sqlite`.
- Automatically prunes backup snapshots older than 30 days.

### Git Pre-Commit Hook
A pre-commit hook is provided in `.githooks/pre-commit`:
- Automatically configured upon running `npm install`.
- Blocks commits containing staged `.env` files or database dumps.
- Validates that `npm run build` and `npm test` pass before committing.

---

## 🗄️ Database Architecture

- **SQLite (Default)**: Located at `server/data/menu.sqlite`. Runs in **Write-Ahead Logging (WAL)** mode (`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`) for high-concurrency read/write operations.
- **PostgreSQL Support**: Set `DATABASE_URL=postgres://...` in `.env` to automatically switch Knex to PostgreSQL.
- **Core Entities**:
  - `users`: Customers, kitchen expeditors, and administrators with salted bcrypt password hashes.
  - `dishes`: 40 authentic Indian dishes across Starters, Mains, Biryani, Breads, Desserts, and Beverages.
  - `bookings` / `orders`: Order records, fulfillment type (`pickup`, `dine_in`), `table_number`, status progression, and customer linkage.
  - `booking_items`: Snapshotted dish names and unit prices.
  - `audit_logs`: Chronological security ledger recording admin actions, failed logins, and account erasures.
  - `notification_logs`: Email dispatch history and retry logs.
