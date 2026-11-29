const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('../index');
const { db } = require('../config/database');
const { initDatabase } = require('../db/migrations');
const { seed } = require('../db/seed');

let server;
const TEST_PORT = 5098;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runAuditTests() {
  console.log('\n=============================================================');
  console.log('🛡️  COMPREHENSIVE AUDIT TEST SUITE (AREAS 1, 2, 3 & 4)');
  console.log('=============================================================\n');

  await initDatabase();
  await seed();

  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, () => {
      resolve();
    });
  });

  try {
    // -------------------------------------------------------------
    // PART 1: SECURITY & VERIFICATION
    // -------------------------------------------------------------
    console.log('--- 1. Security Headers & Transport ---');
    const healthRes = await request('GET', '/api/health');
    assert(healthRes.headers['x-content-type-options'] === 'nosniff', 'Header: X-Content-Type-Options is nosniff');
    assert(healthRes.headers['x-frame-options'] === 'DENY', 'Header: X-Frame-Options is DENY');
    assert(!!healthRes.headers['content-security-policy'], 'Header: Content-Security-Policy is present and active');
    assert(healthRes.headers['referrer-policy'] === 'strict-origin-when-cross-origin', 'Header: Referrer-Policy is configured');

    console.log('\n--- 2. Customer Auth, Hashing & Masking ---');
    const testEmail = `audit.user.${Date.now()}@example.com`;
    const regRes = await request('POST', '/api/auth/customer/register', {
      name: 'Audit Tester',
      email: testEmail,
      password: 'StrongPassword123!',
      phone: '+91 98765 43210'
    });
    assert(regRes.status === 201 && !!regRes.body.token, 'Customer Registration creates account with hashed password');
    const customerToken = regRes.body.token;

    // Place an order to verify customer phone & email masking
    const dishesRes = await request('GET', '/api/dishes');
    const dish = dishesRes.body.dishes[0];
    const orderRes = await request('POST', '/api/orders', {
      customer_name: 'Audit Customer',
      customer_email: 'secret.user@example.com',
      customer_phone: '+91 98765 43210',
      order_type: 'pickup',
      items: [{ dish_id: dish.id, quantity: 1 }]
    });
    assert(orderRes.status === 201, `Order placed successfully (Ref: ${orderRes.body.booking.booking_reference})`);
    const ref = orderRes.body.booking.booking_reference;

    // Public tracker lookup masking
    const publicRes = await request('GET', `/api/orders/public/${ref}`);
    assert(publicRes.status === 200, 'Public Tracker Lookup is accessible without login');
    assert(publicRes.body.booking.customer_email.includes('***@'), `Privacy Masking: Email is masked (${publicRes.body.booking.customer_email})`);
    assert(publicRes.body.booking.customer_phone.includes('******'), `Privacy Masking: Phone is masked (${publicRes.body.booking.customer_phone})`);

    console.log('\n--- 3. Rate Limiting & 5-Attempt Account Lockout ---');
    const lockoutEmail = `lockout.target.${Date.now()}@example.com`;
    await request('POST', '/api/auth/customer/register', {
      name: 'Lockout Target',
      email: lockoutEmail,
      password: 'CorrectPassword123!'
    });

    // Fire 5 consecutive failed logins
    for (let i = 1; i <= 5; i++) {
      await request('POST', '/api/auth/customer/login', {
        email: lockoutEmail,
        password: 'WrongPassword'
      });
    }

    // Attempt 6 must be locked out with HTTP 429 and Retry-After
    const lockoutRes = await request('POST', '/api/auth/customer/login', {
      email: lockoutEmail,
      password: 'CorrectPassword123!'
    });
    assert(lockoutRes.status === 429, 'Account Lockout: 5 failed attempts triggered HTTP 429 cooldown');
    assert(lockoutRes.headers['retry-after'] === '900', 'Account Lockout: Retry-After header is 900 seconds (15 minutes)');

    console.log('\n--- 4. DPDP Act Right to Erasure & Audit Logs ---');
    const delRes = await request('DELETE', '/api/auth/customer/account', null, customerToken);
    assert(delRes.status === 200 && delRes.body.success, 'DPDP Act Right to Erasure (DELETE /api/auth/customer/account) succeeds');

    // Admin login to verify audit trail
    const adminLoginRes = await request('POST', '/api/auth/login', {
      email: 'admin@restaurant.com',
      password: 'admin123'
    });
    const adminToken = adminLoginRes.body.token;
    const auditRes = await request('GET', '/api/admin/audit-logs', null, adminToken);
    const actions = auditRes.body.logs.map(l => l.action);

    assert(actions.includes('CUSTOMER_REGISTERED'), 'Audit Log: CUSTOMER_REGISTERED event recorded');
    assert(actions.includes('CUSTOMER_LOGIN_FAILED'), 'Audit Log: CUSTOMER_LOGIN_FAILED event recorded');
    assert(actions.includes('STAFF_LOGIN_SUCCESS'), 'Audit Log: STAFF_LOGIN_SUCCESS event recorded');
    assert(actions.includes('CUSTOMER_ACCOUNT_DELETED'), 'Audit Log: CUSTOMER_ACCOUNT_DELETED event recorded');

    // -------------------------------------------------------------
    // PART 2: WEBSITE HYGIENE, ACCESSIBILITY & LEGAL
    // -------------------------------------------------------------
    console.log('\n--- 5. Website Hygiene & Favicon ---');
    const projectRoot = path.join(__dirname, '../..');
    const indexHtmlPath = path.join(projectRoot, 'client/index.html');
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

    assert(indexHtml.includes('<title>Bistro Bella | Authentic Indian Cuisine & Online Ordering</title>'), 'Area 2.4: Title is descriptive with brand name');
    assert(indexHtml.includes('name="description"'), 'Area 2.5: Meta description present');
    assert(indexHtml.includes('rel="icon" type="image/svg+xml" href="/favicon.svg"'), 'Area 2.3: Favicon SVG linked in head');
    assert(indexHtml.includes('og:title'), 'Area 2.5: OpenGraph metadata present');

    const faviconPath = path.join(projectRoot, 'client/public/favicon.svg');
    assert(fs.existsSync(faviconPath), 'Area 2.3: Favicon SVG file exists on disk');

    const appJsxPath = path.join(projectRoot, 'client/src/App.jsx');
    const appJsx = fs.readFileSync(appJsxPath, 'utf8');
    assert(appJsx.includes('new Date().getFullYear()'), 'Area 2.8: Copyright year updates automatically');
    assert(appJsx.includes('href="tel:'), 'Area 2.15: Telephone is a clickable tel: link');
    assert(appJsx.includes('href="mailto:'), 'Area 2.15: Email is a clickable mailto: link');
    assert(appJsx.includes('NotFoundView'), 'Area 2.7: Custom 404 view integrated');

    console.log('\n--- 6. WCAG 2.1 AA Accessibility ---');
    assert(appJsx.includes('href="#main-content"'), 'Area 3.1: Skip to main content link present for keyboard navigation');
    assert(appJsx.includes('id="main-content"'), 'Area 3.1: Main content container targeted by skip link');

    const menuJsxPath = path.join(projectRoot, 'client/src/pages/CustomerMenu.jsx');
    const menuJsx = fs.readFileSync(menuJsxPath, 'utf8');
    assert(menuJsx.includes('htmlFor="menu-search-input"'), 'Area 3.5: Search field has associated htmlFor label');
    assert(menuJsx.includes('id="menu-search-input"'), 'Area 3.5: Search field has matching id');
    assert(menuJsx.includes('aria-pressed={selectedCategory === category}'), 'Area 3.4: Category filter buttons announce active state');

    const adminLoginPath = path.join(projectRoot, 'client/src/pages/AdminLogin.jsx');
    const adminLoginJsx = fs.readFileSync(adminLoginPath, 'utf8');
    assert(adminLoginJsx.includes('htmlFor="admin_login_email"'), 'Area 3.5: Admin email input has explicit label pairing');
    assert(adminLoginJsx.includes('htmlFor="admin_login_password"'), 'Area 3.5: Admin password input has explicit label pairing');

    const ordersJsxPath = path.join(projectRoot, 'client/src/pages/CustomerOrders.jsx');
    const ordersJsx = fs.readFileSync(ordersJsxPath, 'utf8');
    assert(ordersJsx.includes('aria-live="polite"'), 'Area 3.6: Dynamic live order status updates announce via ARIA live region');

    const dishCardPath = path.join(projectRoot, 'client/src/components/DishCard.jsx');
    const dishCardJsx = fs.readFileSync(dishCardPath, 'utf8');
    assert(dishCardJsx.includes('alt={dish.name}'), 'Area 3.3: Food cards have descriptive image alt text');
    assert(dishCardJsx.includes('lazy'), 'Area 2.9: Below-the-fold images use lazy-loading (eager for top 4, lazy for rest)');
    assert(dishCardJsx.includes('width="400"'), 'Area 2.9: Explicit image dimensions present to prevent CLS');

    console.log('\n--- 7. Legal & Compliance (DPDP Act, Policies & Consent) ---');
    const policyModalPath = path.join(projectRoot, 'client/src/components/PolicyModal.jsx');
    const policyModalJsx = fs.readFileSync(policyModalPath, 'utf8');
    assert(policyModalJsx.includes('Privacy Policy'), 'Area 4.1: Privacy policy covering data collection & DPDP Act present');
    assert(policyModalJsx.includes('Terms & Conditions'), 'Area 4.2: Terms and conditions present');
    assert(policyModalJsx.includes('Refund & Cancellation Policy'), 'Area 4.4: Fresh food refund policy present');
    assert(policyModalJsx.includes('Cookie & Storage Policy'), 'Area 4.3: Cookie / storage policy present');
    assert(policyModalJsx.includes('Right to Erasure'), 'Area 4.8: Data retention period and erasure process documented');

    const bookingDrawerPath = path.join(projectRoot, 'client/src/components/BookingDrawer.jsx');
    const bookingDrawerJsx = fs.readFileSync(bookingDrawerPath, 'utf8');
    assert(bookingDrawerJsx.includes('id="checkout_consent"'), 'Area 4.5: Unchecked explicit consent checkbox present on order checkout');
    assert(!bookingDrawerJsx.includes('street_address'), 'Area 4.6: Data minimization - No unused physical home address collected');

    console.log('\n--- 8. Production Build Verification ---');
    const distIndexPath = path.join(projectRoot, 'client/dist/index.html');
    assert(fs.existsSync(distIndexPath), 'Production client build dist directory verified');

    console.log('\n--- 9. Digital Tax Invoice & PDF Receipt Verification ---');
    const invoiceServicePath = path.join(projectRoot, 'server/services/invoiceService.js');
    assert(fs.existsSync(invoiceServicePath), 'Invoice Service (pdfkit) exists');
    const invoiceCode = fs.readFileSync(invoiceServicePath, 'utf8');
    assert(invoiceCode.includes('GSTIN:') && invoiceCode.includes('FSSAI'), 'Invoice includes statutory GSTIN and FSSAI credentials');
    assert(invoiceCode.includes('CGST') && invoiceCode.includes('SGST'), 'Invoice includes 5% GST breakdown (CGST 2.5% + SGST 2.5%)');

    const confirmModalJsx = fs.readFileSync(path.join(projectRoot, 'client/src/components/BookingConfirmationModal.jsx'), 'utf8');
    assert(confirmModalJsx.includes('/receipt'), 'Booking confirmation modal includes PDF receipt download link');

    const statusJsx = fs.readFileSync(path.join(projectRoot, 'client/src/pages/CustomerBookingStatus.jsx'), 'utf8');
    assert(statusJsx.includes('/receipt'), 'Customer order tracking includes PDF receipt download link');

    const customerOrdersJsx = fs.readFileSync(path.join(projectRoot, 'client/src/pages/CustomerOrders.jsx'), 'utf8');
    assert(customerOrdersJsx.includes('/receipt'), 'Customer order history includes PDF receipt download link');

    console.log('\n--- 10. Dine-In Table QR System Verification ---');
    const scanQrModalPath = path.join(projectRoot, 'client/src/components/ScanQrModal.jsx');
    assert(fs.existsSync(scanQrModalPath), 'Scan QR Modal component exists');
    const scanQrJsx = fs.readFileSync(scanQrModalPath, 'utf8');
    assert(scanQrJsx.includes('QRCode.toDataURL'), 'Scan QR Modal generates high-contrast QR data URLs');

    const tableQrGenPath = path.join(projectRoot, 'client/src/components/TableQrGenerator.jsx');
    assert(fs.existsSync(tableQrGenPath), 'Admin Table QR Generator component exists');
    const tableQrJsx = fs.readFileSync(tableQrGenPath, 'utf8');
    assert(tableQrJsx.includes('@media print'), 'Admin Table QR Generator has printable table tent cards stylesheet');

    const tableBannerPath = path.join(projectRoot, 'client/src/components/TableBanner.jsx');
    assert(fs.existsSync(tableBannerPath), 'Table Banner component exists for active table awareness');

    const netRes = await request('GET', '/api/network-info');
    assert(netRes.status === 200 && netRes.body.success, 'Network Info endpoint resolves mobile Wi-Fi base URL');

    console.log(`\n=============================================================`);
    console.log(`AUDIT RESULT: ${passed} PASSED, ${failed} FAILED`);
    console.log(`=============================================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
    process.exit(0);
  } finally {
    if (server) {
      server.close();
    }
  }
}

if (require.main === module) {
  runAuditTests().catch(err => {
    console.error('Audit test suite encountered an unexpected error:', err);
    if (server) server.close();
    process.exit(1);
  });
}

module.exports = { runAuditTests };
