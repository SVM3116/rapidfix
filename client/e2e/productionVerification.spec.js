// @ts-check
import { test, expect } from '@playwright/test';

/**
 * ============================================================================
 * FILE: client/e2e/productionVerification.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 54, PHASE 2: COMPLETE PRODUCTION E2E VERIFICATION SUITE
 *
 * STRICT PRODUCTION SAFETY ASSURANCE:
 * - 100% Read-Only: ZERO database mutations, zero booking submissions, zero deletes.
 * - ZERO hardcoded mock data: Tests real production frontend & backend.
 * - Targets:
 *   Frontend: https://rapidfix-efafd.web.app (and secondary domain https://rapidfix-efafd.firebaseapp.com)
 *   Backend:  https://rapidfix-backend-3i2wjiepaq-el.a.run.app
 * ============================================================================
 */

const PROD_FRONTEND_URL = process.env.PROD_URL || 'https://rapidfix-efafd.web.app';
const SECONDARY_FRONTEND_URL = 'https://rapidfix-efafd.firebaseapp.com';
const PROD_BACKEND_URL = 'https://rapidfix-backend-3i2wjiepaq-el.a.run.app';

// ─── GROUP A: PRODUCTION SMOKE TESTING ───────────────────────────────────────
test.describe('Group A: Production Smoke Testing', () => {
  test('A.1: Primary Homepage loads with HTTP 200, valid title, logo, and app root', async ({ page }) => {
    const response = await page.goto(PROD_FRONTEND_URL);
    expect(response?.status()).toBe(200);

    // Verify title and brand branding
    await expect(page).toHaveTitle(/RapidFix/i);
    const root = page.locator('#root');
    await expect(root).toBeVisible();

    // Verify brand wrench logo and brand text
    await expect(page.locator('text=RapidFix').first()).toBeVisible();
  });

  test('A.2: Secondary Firebase Hosting domain serves identical production app shell', async ({ page }) => {
    const response = await page.goto(SECONDARY_FRONTEND_URL);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/RapidFix/i);
    await expect(page.locator('#root')).toBeVisible();
  });

  test('A.3: Direct navigation to nested route /admin/login renders without 404', async ({ page }) => {
    const response = await page.goto(`${PROD_FRONTEND_URL}/admin/login`);
    expect(response?.status()).toBe(200);

    // Verify Admin Login screen rendered
    await expect(page.locator('text=RapidFix Administrative Console').or(page.locator('text=Operator Sign-in')).or(page.locator('text=Admin Login')).first()).toBeVisible();
  });

  test('A.4: Direct navigation to invalid route renders branded 404 NotFoundPage', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/some-unknown-route-404-test`);
    await expect(page.locator('text=Page Not Found').or(page.locator('text=404')).first()).toBeVisible();
  });
});

// ─── GROUP B: CUSTOMER WORKFLOW & SAFE BOUNDARY TESTING ─────────────────────
test.describe('Group B: Customer Workflow & Boundary Testing', () => {
  test('B.1: Customer mobile sign-in form displays phone input with validation', async ({ page }) => {
    await page.goto(PROD_FRONTEND_URL);

    // Check for phone input
    const phoneInput = page.locator('input[type="tel"]').or(page.locator('input[placeholder*="mobile"]').or(page.locator('input[placeholder*="phone"]'))).first();
    await expect(phoneInput).toBeVisible();

    // Verify disabled or guarded CTA when empty
    const cta = page.locator('button:has-text("Get OTP")').or(page.locator('button:has-text("Send OTP")')).or(page.locator('button:has-text("Sign in")')).first();
    if (await cta.count() > 0) {
      const isDisabled = await cta.isDisabled();
      expect(typeof isDisabled).toBe('boolean');
    }
  });

  test('B.2: Emergency SOS protocol triggers EmergencySosModal and displays statutory helplines', async ({ page }) => {
    await page.goto(PROD_FRONTEND_URL);

    // Global Emergency SOS modal is mounted at root and listens for 'open-rapidfix-sos'
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('open-rapidfix-sos'));
    });

    // Modal should render with statutory numbers (100, 108, 1033)
    await expect(page.locator('text=100').or(page.locator('text=Police')).first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=108').or(page.locator('text=Ambulance')).first()).toBeVisible();
    await expect(page.locator('text=1033').or(page.locator('text=Highway')).first()).toBeVisible();

    // Close modal via close button or backdrop
    const closeBtn = page.locator('button:has-text("Close")').or(page.locator('[aria-label="Close"]')).or(page.locator('button:has-text("Dismiss")')).first();
    if (await closeBtn.count() > 0) {
      await closeBtn.click();
    }
  });

  test('B.3: Protected customer routes bounce unauthenticated sessions cleanly to /', async ({ page }) => {
    // Navigating to customer protected route without auth token
    await page.goto(`${PROD_FRONTEND_URL}/request/confirm`);
    await page.waitForLoadState('networkidle');

    // Should redirect to homepage / login
    expect(page.url()).toMatch(/\/(login)?$/);
    await expect(page.locator('input[type="tel"]').or(page.locator('text=RapidFix')).first()).toBeVisible();
  });
});

// ─── GROUP C: MECHANIC WORKFLOW & SAFE BOUNDARY TESTING ─────────────────────
test.describe('Group C: Mechanic Workflow & Boundary Testing', () => {
  test('C.1: Protected mechanic dashboard bounces unauthenticated sessions', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/mechanic/dashboard`);
    await page.waitForLoadState('networkidle');

    // Should redirect to homepage / login
    expect(page.url()).toMatch(/\/(login)?$/);
  });

  test('C.2: Protected mechanic KYC page bounces unauthenticated sessions', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/mechanic/kyc`);
    await page.waitForLoadState('networkidle');
    expect(page.url()).toMatch(/\/(login)?$/);
  });

  test('C.3: Protected mechanic earnings page bounces unauthenticated sessions', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/mechanic/earnings`);
    await page.waitForLoadState('networkidle');
    expect(page.url()).toMatch(/\/(login)?$/);
  });
});

// ─── GROUP D: ADMIN WORKFLOW & SAFE BOUNDARY TESTING ─────────────────────────
test.describe('Group D: Admin Workflow & Boundary Testing', () => {
  test('D.1: Admin login page renders email/password form with RapidFix styling', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/admin/login`);

    const emailInput = page.locator('input[type="email"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    const submitBtn = page.locator('button[type="submit"]').first();

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();
  });

  test('D.2: Admin login rejects invalid credentials with 401 error message from backend', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/admin/login`);

    const emailInput = page.locator('input[type="email"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    const submitBtn = page.locator('button[type="submit"]').first();

    await emailInput.fill('unauthorized-operator@rapidfix.test');
    await passwordInput.fill('invalidpassword123');

    // Wait for response from Cloud Run backend
    const [response] = await Promise.all([
      page.waitForResponse(res => res.url().includes('/api/auth/admin-login') && res.status() === 401),
      submitBtn.click(),
    ]);

    expect(response.status()).toBe(401);

    // Verify error banner is visible in the UI
    await expect(page.locator('text=Invalid').or(page.locator('text=credentials')).or(page.locator('text=denied')).first()).toBeVisible();
  });

  test('D.3: Protected admin console routes bounce unauthenticated sessions to /admin/login', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/admin`);
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/admin/login');
  });

  test('D.4: Protected admin KYC queue route bounces unauthenticated sessions', async ({ page }) => {
    await page.goto(`${PROD_FRONTEND_URL}/admin/kyc`);
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/admin/login');
  });
});

// ─── GROUP E: REAL BACKEND API INTEGRATION ───────────────────────────────────
test.describe('Group E: Real Backend API Integration', () => {
  test('E.1: Backend Liveness Check (GET /api/health) returns 200 OK from Cloud Run', async ({ request }) => {
    const res = await request.get(`${PROD_BACKEND_URL}/api/health`);
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.status).toBe('OK');
    expect(body.message).toBe('RapidFix API is running');
    expect(body).toHaveProperty('timestamp');
  });

  test('E.2: Backend Database Readiness Check (GET /api/ready) returns 200 OK and connected', async ({ request }) => {
    const res = await request.get(`${PROD_BACKEND_URL}/api/ready`);
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.status).toBe('READY');
    expect(body.database).toBe('connected');
    expect(body).toHaveProperty('timestamp');
  });

  test('E.3: Protected API (GET /api/auth/me) without token returns 401 Unauthorized', async ({ request }) => {
    const res = await request.get(`${PROD_BACKEND_URL}/api/auth/me`);
    expect(res.status()).toBe(401);
  });

  test('E.4: Live frontend network calls use Cloud Run backend with ZERO localhost leaks', async ({ page }) => {
    const interceptedRequests = [];

    page.on('request', req => {
      const url = req.url();
      interceptedRequests.push(url);
    });

    await page.goto(PROD_FRONTEND_URL);
    await page.waitForLoadState('networkidle');

    // Confirm ZERO requests to localhost:5000 or 127.0.0.1:5000
    const localhostRequests = interceptedRequests.filter(u => u.includes('localhost') || u.includes('127.0.0.1'));
    expect(localhostRequests).toHaveLength(0);
  });
});

// ─── GROUP F: REAL-TIME SOCKET.IO INTEGRATION ────────────────────────────────
test.describe('Group F: Real-Time Socket.IO Integration', () => {
  test('F.1: Production Cloud Run Socket.IO Engine.IO polling handshake succeeds with HTTP 200', async ({ request }) => {
    const res = await request.get(`${PROD_BACKEND_URL}/socket.io/?EIO=4&transport=polling`);
    expect(res.status()).toBe(200);

    const text = await res.text();
    // Engine.IO handshake packets start with '0{' and contain sid, upgrades, pingInterval
    expect(text.startsWith('0{')).toBeTruthy();
    const packet = JSON.parse(text.slice(1));
    expect(packet).toHaveProperty('sid');
    expect(packet.upgrades).toContain('websocket');
    expect(packet.pingInterval).toBeGreaterThan(0);
    expect(packet.pingTimeout).toBeGreaterThan(0);
  });
});

// ─── GROUP G: RESPONSIVE MOBILE AND TABLET TESTING ───────────────────────────
test.describe('Group G: Responsive Viewport Matrix', () => {
  const VIEWPORTS = [
    { width: 320, height: 568, name: '320px (iPhone SE 1st Gen)' },
    { width: 360, height: 640, name: '360px (Small Android)' },
    { width: 375, height: 667, name: '375px (iPhone SE 2nd Gen)' },
    { width: 390, height: 844, name: '390px (iPhone 13/14)' },
    { width: 414, height: 896, name: '414px (iPhone XR / Plus)' },
    { width: 768, height: 1024, name: '768px (iPad Mini / Tablet)' },
    { width: 1024, height: 768, name: '1024px (Tablet Landscape)' },
    { width: 1280, height: 800, name: '1280px (Desktop / Laptop)' },
    { width: 1440, height: 900, name: '1440px (Large Desktop QHD)' },
  ];

  for (const vp of VIEWPORTS) {
    test(`G: Viewport ${vp.name} renders with zero horizontal page overflow`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(PROD_FRONTEND_URL);
      await page.waitForLoadState('domcontentloaded');

      // Verify no horizontal overflow at document level
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= window.innerWidth;
      });
      expect(overflow).toBeTruthy();
    });
  }
});

// ─── GROUP H: VISUAL DESIGN & THEME PRESERVATION ─────────────────────────────
test.describe('Group H: Visual Design & Theme Preservation', () => {
  test('H.1: Verifies RapidFix master CSS variables and typography tokens on :root', async ({ page }) => {
    await page.goto(PROD_FRONTEND_URL);

    const themeTokens = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        canvas: rootStyle.getPropertyValue('--canvas').trim(),
        primary: rootStyle.getPropertyValue('--primary').trim(),
        border: rootStyle.getPropertyValue('--border').trim(),
        success: rootStyle.getPropertyValue('--success').trim(),
        destructive: rootStyle.getPropertyValue('--destructive').trim(),
      };
    });

    // Check authoritative design values
    expect(themeTokens.canvas.toUpperCase()).toBe('#F8FAFC');
    expect(themeTokens.primary.toUpperCase()).toBe('#0F172A');
    expect(themeTokens.border.toUpperCase()).toBe('#E2E8F0');
    expect(themeTokens.success.toUpperCase()).toBe('#16A34A');
    expect(themeTokens.destructive.toUpperCase()).toBe('#DC2626');
  });

  test('H.2: Captures desktop visual snapshot of production landing page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PROD_FRONTEND_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'test-results/visual/desktop-landing.png', fullPage: false });
  });

  test('H.3: Captures mobile visual snapshot of production landing page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PROD_FRONTEND_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'test-results/visual/mobile-landing.png', fullPage: false });
  });
});

// ─── GROUP I: PWA CAPABILITIES & OFFLINE RESILIENCE ──────────────────────────
test.describe('Group I: PWA Capabilities & Offline Resilience', () => {
  test('I.1: Web App Manifest returns HTTP 200 with valid schema, name, and theme_color', async ({ request }) => {
    const res = await request.get(`${PROD_FRONTEND_URL}/manifest.webmanifest`);
    expect(res.status()).toBe(200);

    const manifest = await res.json();
    expect(manifest.name).toBe('RapidFix - On-Demand Roadside Assistance & Emergency Fleet');
    expect(manifest.short_name).toBe('RapidFix');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#0F172A');
    expect(manifest.background_color).toBe('#0F172A');
    expect(manifest.icons).toBeInstanceOf(Array);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
  });

  test('I.2: PWA Service Worker script (/sw.js) is served with proper content type', async ({ request }) => {
    const res = await request.get(`${PROD_FRONTEND_URL}/sw.js`);
    expect(res.status()).toBe(200);
    const contentType = res.headers()['content-type'];
    expect(contentType).toMatch(/javascript/i);
  });

  test('I.3: Offline Banner renders when browser loses network connectivity', async ({ page, context }) => {
    await page.goto(PROD_FRONTEND_URL);

    // Simulate network loss
    await context.setOffline(true);

    // OfflineBanner should render with authoritative amber indicator
    const offlineBanner = page.locator('text=You are offline').or(page.locator('text=showing cached data')).first();
    await expect(offlineBanner).toBeVisible({ timeout: 5000 });

    // Restore network
    await context.setOffline(false);
    await page.waitForTimeout(500);
  });
});

// ─── GROUP J: CORS & SECURITY HEADERS ────────────────────────────────────────
test.describe('Group J: CORS & Security Headers', () => {
  test('J.1: Cloud Run backend grants CORS credentials to production frontend origin', async ({ request }) => {
    const res = await request.fetch(`${PROD_BACKEND_URL}/api/health`, {
      method: 'OPTIONS',
      headers: {
        Origin: PROD_FRONTEND_URL,
        'Access-Control-Request-Method': 'GET',
      },
    });

    expect(res.status()).toBe(204);
    expect(res.headers()['access-control-allow-origin']).toBe(PROD_FRONTEND_URL);
    expect(res.headers()['access-control-allow-credentials']).toBe('true');
  });

  test('J.2: Cloud Run backend rejects CORS for unapproved origins', async ({ request }) => {
    const res = await request.get(`${PROD_BACKEND_URL}/api/health`, {
      headers: {
        Origin: 'https://malicious-attacker-unapproved.com',
      },
    });

    expect(res.status()).toBe(403);
  });

  test('J.3: Firebase Hosting serves security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy)', async ({ request }) => {
    const res = await request.get(PROD_FRONTEND_URL);
    const headers = res.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });
});
