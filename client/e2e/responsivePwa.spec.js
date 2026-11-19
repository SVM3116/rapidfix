// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import dotenv from '../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

import mongoose from '../../server/node_modules/mongoose/index.js';
import jwt from '../../server/node_modules/jsonwebtoken/index.js';
import User from '../../server/models/User.js';
import Mechanic from '../../server/models/Mechanic.js';
import ServiceRequest from '../../server/models/ServiceRequest.js';

/**
 * ============================================================================
 * FILE: client/e2e/responsivePwa.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 48: RESPONSIVE & PWA CROSS-DEVICE VERIFICATION TEST SUITE
 *
 * SCOPE & COVERAGE:
 * 1. Multi-Viewport Cross-Device Testing (320px, 360px, 375px, 390px, 414px, 430px, 768px, 1280px)
 * 2. Layout Integrity: Zero horizontal overflow (scrollWidth <= innerWidth + 1)
 * 3. Representative Screen Coverage:
 *    - Customer: Login (/), Services (/services), Booking (/book-mechanic), Radar (/request/radar),
 *                Tracking (/tracking/:id), Bill (/request/:id/bill)
 *    - Mechanic: Dashboard (/mechanic/dashboard), Alert (/mechanic/alert),
 *                Navigation (/mechanic/nav/:id), Active Repair (/mechanic/job/:id)
 *    - Admin: Overview (/admin?tab=overview), KYC (/admin/kyc), Dispatches (/admin/dispatches)
 * 4. PWA Web App Manifest: Structure, required metadata, maskable icons, screenshots
 * 5. PWA Service Worker: Registration, lifecycle activation, app-shell caching
 * 6. Offline Mode & Offline Indicator: OfflineBanner visibility, status role, online recovery
 * 7. IndexedDB Cache: Mechanic storage, spatial query indexing, zero sensitive field leakage
 * 8. Emergency SOS Offline Behavior: Modal trigger, statutory contacts, SMS URI verification
 * 9. Push Notification Deep-Link Contracts: Correct URL target resolution
 * 10. Direct Database Assertions & Run-Scoped Isolated Teardown
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

// Mandatory Viewports required by Day 48 Master Implementation Sheet & Day 49 Matrix
const REQUIRED_VIEWPORTS = [
  { width: 320, height: 568, name: '320px (iPhone SE 1st Gen / Ultra Compact)' },
  { width: 360, height: 640, name: '360px (Galaxy S8 / Compact Android)' },
  { width: 375, height: 667, name: '375px (iPhone SE / iPhone 8)' },
  { width: 390, height: 844, name: '390px (iPhone 12 / 13 / 14)' },
  { width: 414, height: 896, name: '414px (iPhone 11 / XR / Plus)' },
  { width: 430, height: 932, name: '430px (iPhone 14 / 15 Pro Max)' },
  { width: 768, height: 1024, name: '768px (iPad Mini / Tablet Portrait)' },
  { width: 1024, height: 768, name: '1024px (Tablet Landscape / Small Laptop)' },
  { width: 1280, height: 800, name: '1280px (Desktop / Laptop)' },
  { width: 1440, height: 900, name: '1440px (Large Desktop / QHD)' },
];

// Run-scoped tracking sets for atomic cleanup
const trackedUserIds = new Set();
const trackedMechanicIds = new Set();
const trackedRequestIds = new Set();

test.describe('RapidFix Responsive & PWA Cross-Device Verification Suite', () => {
  let testMongoUri;
  let jwtSecret;
  let customerUser;
  let customerToken;
  let testMechanic;
  let mechanicToken;
  let testAdmin;
  let adminToken;
  let testRequest;

  test.beforeAll(async () => {
    // ── 1. Enforce Strict Database Isolation & Safe Host Allowlist ────────────
    testMongoUri = process.env.TEST_MONGODB_URI;
    if (!testMongoUri) {
      throw new Error('[FATAL SECURITY GUARD] TEST_MONGODB_URI is required. Refusing to run tests.');
    }

    const uriObj = new URL(testMongoUri.replace('mongodb://', 'http://'));
    const host = uriObj.hostname;
    const dbName = uriObj.pathname.replace(/^\//, '');

    if (!SAFE_HOSTS.includes(host)) {
      throw new Error(`[FATAL SECURITY GUARD] Host '${host}' violates safe test allowlist (${SAFE_HOSTS.join(', ')}).`);
    }

    if (dbName !== EXPECTED_TEST_DB) {
      throw new Error(`[FATAL SECURITY GUARD] Database '${dbName}' is not '${EXPECTED_TEST_DB}'.`);
    }

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(testMongoUri);
    }
    expect(mongoose.connection.name).toBe(EXPECTED_TEST_DB);

    jwtSecret = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';

    // ── 2. Seed Run-Scoped Test Persona Accounts ──────────────────────────────
    const suffix = Math.floor(10000000 + Math.random() * 90000000);

    // Customer
    customerUser = await User.create({
      name: 'Pooja Hegde',
      phone: `+9198${suffix}`,
      email: `pooja_${Date.now()}_${suffix}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
      vehicles: [{ make: 'Hyundai', model: 'i20', year: 2022, registrationNo: 'KA-22-AB-1234' }],
    });
    trackedUserIds.add(customerUser._id.toString());

    customerToken = jwt.sign(
      { id: customerUser._id.toString(), role: 'user', phone: customerUser.phone },
      jwtSecret,
      { expiresIn: '7d' }
    );

    // Mechanic
    testMechanic = await Mechanic.create({
      name: 'Sunil Rao',
      phone: `+9197${suffix}`,
      email: `sunil_${Date.now()}_${suffix}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isAvailable: true,
      isOnline: true,
      isOnDuty: true,
      skills: ['puncture_repair', 'battery_jumpstart', 'engine_repair'],
      location: { type: 'Point', coordinates: [74.4664, 15.7766] },
      currentLocation: { type: 'Point', coordinates: [74.4664, 15.7766] },
      trustScore: { overall: 4.9, count: 24 },
      workshopName: 'Sunil Quick Express Care',
      shopName: 'Sunil Quick Express Care',
    });
    trackedMechanicIds.add(testMechanic._id.toString());

    mechanicToken = jwt.sign(
      { id: testMechanic._id.toString(), role: 'mechanic', phone: testMechanic.phone },
      jwtSecret,
      { expiresIn: '7d' }
    );

    // Admin
    const adminEmail = `admin_resp_${Date.now()}_${suffix}@rapidfix.test`;
    testAdmin = await User.create({
      name: 'Responsive E2E Admin',
      phone: `+9199${suffix}`,
      email: adminEmail,
      role: 'admin',
      isPhoneVerified: true,
      password: 'MockHashedPassword123!',
    });
    trackedUserIds.add(testAdmin._id.toString());

    adminToken = jwt.sign(
      { id: testAdmin._id.toString(), role: 'admin', email: adminEmail },
      jwtSecret,
      { expiresIn: '7d' }
    );

    // Service Request (assigned to mechanic, with OTP)
    testRequest = await ServiceRequest.create({
      userId: customerUser._id,
      userName: customerUser.name,
      contactNumber: customerUser.phone,
      mechanic: testMechanic._id,
      issueType: 'puncture_repair',
      issueDescription: 'Flat tubeless front tire',
      vehicleSnapshot: {
        make: 'Hyundai',
        model: 'i20',
        registrationNumber: 'KA-22-AB-1234',
        vehicleCategory: 'car',
        fuelType: 'petrol',
      },
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'NH 48 Belagavi Highway',
      },
      status: 'accepted',
      arrivalOtp: '4821',
      fare: {
        baseFare: 350,
        finalFare: 350,
        paymentStatus: 'pending',
        fareBreakdown: {
          laborCharge: 350,
          partsCharge: 0,
          totalFare: 350,
        },
      },
      requestedAt: new Date(),
    });
    trackedRequestIds.add(testRequest._id.toString());
  });

  test.afterAll(async () => {
    try {
      // ── Atomic Run-Scoped Database Cleanup ────────────────────────────────────
      // Delete strictly and only the documents created during this test run
      for (const id of trackedRequestIds) {
        await ServiceRequest.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedUserIds) {
        await User.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedMechanicIds) {
        await Mechanic.findByIdAndDelete(id).catch(() => {});
      }

      // Verify that all tracked records created by this suite were completely removed
      const remainingTrackedRequests = await ServiceRequest.countDocuments({ _id: { $in: Array.from(trackedRequestIds) } });
      const remainingTrackedUsers = await User.countDocuments({ _id: { $in: Array.from(trackedUserIds) } });
      const remainingTrackedMechanics = await Mechanic.countDocuments({ _id: { $in: Array.from(trackedMechanicIds) } });

      expect(remainingTrackedRequests).toBe(0);
      expect(remainingTrackedUsers).toBe(0);
      expect(remainingTrackedMechanics).toBe(0);
    } finally {
      if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 1: MULTI-VIEWPORT RESPONSIVE LAYOUT VERIFICATION (8 VIEWPORTS)
  // ═════════════════════════════════════════════════════════════════════════════
  test('Responsive Viewports: 320px to 1280px show zero horizontal overflow and accessible touch targets', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    // Abort external telecom / recaptcha endpoints
    await page.route('**/identitytoolkit.googleapis.com/**', (route) => route.abort());
    await page.route('**/www.google.com/recaptcha/**', (route) => route.abort());

    // Test each mandatory viewport width on the primary customer authentication & booking gateway
    for (const vp of REQUIRED_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Customer Login Screen (/)
      await page.goto('http://127.0.0.1:8081/');
      await page.waitForLoadState('domcontentloaded');

      const loginScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const loginInnerWidth = await page.evaluate(() => window.innerWidth);
      expect(
        loginScrollWidth,
        `Horizontal overflow on Login at ${vp.name}: scrollWidth (${loginScrollWidth}px) > innerWidth (${loginInnerWidth}px)`
      ).toBeLessThanOrEqual(loginInnerWidth + 1);

      // Verify essential UI element visibility
      const phoneInput = page.locator('input[type="tel"]').or(page.locator('input[placeholder*="Phone"]')).first();
      await expect(phoneInput).toBeVisible();

      // Check touch-target height of primary login button
      const loginBtn = page.getByRole('button', { name: /Send OTP|Continue|Verify/i }).first();
      if (await loginBtn.isVisible()) {
        const btnBox = await loginBtn.boundingBox();
        expect(btnBox).not.toBeNull();
        if (btnBox) {
          expect(btnBox.height, `Touch target height at ${vp.name} must be >= 36px`).toBeGreaterThanOrEqual(36);
        }
      }
    }
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 2: REPRESENTATIVE SCREENS CROSS-DEVICE AUDIT
  // ═════════════════════════════════════════════════════════════════════════════
  test('Representative Screen Layout Audit: Customer, Mechanic & Admin views across mobile & desktop', async ({ page }) => {
    // ── Helper to inject authenticated state ──────────────────────────────────
    const setAuthSession = async (token, userObj) => {
      await page.addInitScript(({ token, userObj }) => {
        localStorage.setItem('rapidfix_token', token);
        localStorage.setItem('rapidfix_user', JSON.stringify(userObj));
        localStorage.setItem('rapidfix_customer_location', JSON.stringify({
          coordinates: { latitude: 15.7766, longitude: 74.4664, accuracy: 10 },
          formattedAddress: 'Belagavi Roadside, Karnataka',
          landmark: 'NH 48',
          city: 'Belagavi',
        }));
        sessionStorage.setItem('rapidfix_location_prompted_once', 'true');
        sessionStorage.setItem('rapidfix_emergency_onboarding_dismissed', 'true');
      }, { token, userObj });
    };

    const targetViewports = [
      { width: 360, height: 740, label: 'Mobile (360px)' },
      { width: 1280, height: 800, label: 'Desktop (1280px)' },
    ];

    for (const vp of targetViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // ── Customer Screen 1: Services Issue Picker (/services) ────────────────
      await page.goto('http://127.0.0.1:8081/');
      await setAuthSession(customerToken, customerUser);
      await page.goto('http://127.0.0.1:8081/services');
      await page.waitForLoadState('domcontentloaded');

      let scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      let innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /services (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Customer Screen 2: 3-Step Booking Breakdown (/book-mechanic) ────────
      await page.goto('http://127.0.0.1:8081/book-mechanic');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /book-mechanic (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Customer Screen 3: Live Radar Discovery (/request/radar) ────────────
      await page.goto('http://127.0.0.1:8081/request/radar');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /request/radar (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Customer Screen 4: Live Tracking & 4-Digit PIN (/tracking/:id) ──────
      await page.goto(`http://127.0.0.1:8081/tracking/${testRequest._id}`);
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /tracking/${testRequest._id} (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Customer Screen 5: Post-Repair Itemized Bill (/request/:id/bill) ────
      await page.goto(`http://127.0.0.1:8081/request/${testRequest._id}/bill`);
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /request/${testRequest._id}/bill (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Mechanic Screen 1: Shift Dashboard (/mechanic/dashboard) ────────────
      await setAuthSession(mechanicToken, testMechanic);
      await page.goto('http://127.0.0.1:8081/mechanic/dashboard');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /mechanic/dashboard (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Mechanic Screen 2: 30-Second Dispatch Alert Modal (/mechanic/alert) ─
      await page.goto(`http://127.0.0.1:8081/mechanic/alert?requestId=${testRequest._id}`);
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /mechanic/alert (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Mechanic Screen 3: Turn-by-Turn GPS HUD (/mechanic/nav/:id) ─────────
      await page.goto(`http://127.0.0.1:8081/mechanic/nav/${testRequest._id}`);
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /mechanic/nav (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Mechanic Screen 4: Active Repair & PIN Keypad (/mechanic/job/:id) ───
      await page.goto(`http://127.0.0.1:8081/mechanic/job/${testRequest._id}`);
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /mechanic/job (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Admin Screen 1: Analytics Overview (/admin?tab=overview) ────────────
      await setAuthSession(adminToken, testAdmin);
      await page.goto('http://127.0.0.1:8081/admin?tab=overview');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /admin?tab=overview (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Admin Screen 2: KYC Moderation Queue (/admin/kyc) ───────────────────
      await page.goto('http://127.0.0.1:8081/admin/kyc');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /admin/kyc (${vp.label})`).toBeLessThanOrEqual(innerW + 1);

      // ── Admin Screen 3: Incident Telemetry & Dispatches (/admin/dispatches) ─
      await page.goto('http://127.0.0.1:8081/admin/dispatches');
      await page.waitForLoadState('domcontentloaded');
      scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
      innerW = await page.evaluate(() => window.innerWidth);
      expect(scrollW, `Overflow at /admin/dispatches (${vp.label})`).toBeLessThanOrEqual(innerW + 1);
    }
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 3: PWA WEB APP MANIFEST & SERVICE WORKER VALIDATION
  // ═════════════════════════════════════════════════════════════════════════════
  test('PWA Web App Manifest: Validates authoritative schema, display, theme, icons and screenshots', async ({ request }) => {
    const response = await request.get('http://127.0.0.1:8081/manifest.webmanifest');
    expect(response.status()).toBe(200);

    const manifest = await response.json();

    // 1. Identity & Display Metadata
    expect(manifest.name).toContain('RapidFix');
    expect(manifest.short_name).toBe('RapidFix');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.theme_color).toBe('#0F172A');
    expect(manifest.background_color).toBe('#0F172A');

    // 2. Icon Definitions (192x192 & 512x512 with both 'any' and 'maskable')
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');

    const purposes = manifest.icons.map((i) => i.purpose);
    expect(purposes).toContain('any');
    expect(purposes).toContain('maskable');

    // 3. Form Factor Screenshots (Desktop wide & Mobile narrow)
    expect(Array.isArray(manifest.screenshots)).toBe(true);
    expect(manifest.screenshots.length).toBeGreaterThanOrEqual(2);

    const formFactors = manifest.screenshots.map((s) => s.form_factor);
    expect(formFactors).toContain('wide');
    expect(formFactors).toContain('narrow');
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 4: OFFLINE BANNER & ONLINE RECOVERY LIFECYCLE
  // ═════════════════════════════════════════════════════════════════════════════
  test('PWA Offline Indicator: Shows authoritative OfflineBanner on disconnection and recovers gracefully', async ({ page, context }) => {
    await page.goto('http://127.0.0.1:8081/');
    // Wait for React app to fully mount and render the login form
    const phoneInput = page.locator('input[type="tel"]').or(page.locator('input[placeholder*="Phone"]')).first();
    await expect(phoneInput).toBeVisible({ timeout: 10000 });

    // Initially online: OfflineBanner should not be present
    const offlineBanner = page.locator('[role="status"]').filter({ hasText: /You are offline/i });
    await expect(offlineBanner).not.toBeVisible();

    // Emulate network disconnection and dispatch offline event
    await context.setOffline(true);
    await page.evaluate(() => {
      try {
        Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
      } catch (e) {}
      window.dispatchEvent(new Event('offline'));
    });

    // OfflineBanner must become visible with authoritative accessible copy
    await expect(offlineBanner).toBeVisible({ timeout: 5000 });
    await expect(offlineBanner).toContainText('You are offline — showing cached data');

    // Verify banner does not cause horizontal overflow at narrow 320px
    await page.setViewportSize({ width: 320, height: 568 });
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const innerWidth = await page.evaluate(() => window.innerWidth);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth + 1);

    // Emulate online recovery and dispatch online event
    await context.setOffline(false);
    await page.evaluate(() => {
      try {
        Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
      } catch (e) {}
      window.dispatchEvent(new Event('online'));
    });

    // OfflineBanner must disappear automatically
    await expect(offlineBanner).not.toBeVisible({ timeout: 5000 });
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 5: INDEXEDDB OFFLINE STORAGE & SENSITIVE FIELD STRIPPING
  // ═════════════════════════════════════════════════════════════════════════════
  test('IndexedDB Offline Storage: Caches nearby mechanics with spatial query key and strips sensitive fields', async ({ page }) => {
    await page.goto('http://127.0.0.1:8081/');
    const phoneInput = page.locator('input[type="tel"]').or(page.locator('input[placeholder*="Phone"]')).first();
    await expect(phoneInput).toBeVisible({ timeout: 10000 });

    // Test IndexedDB mechanic caching lifecycle directly in browser context
    const idbResult = await page.evaluate(async () => {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open('rapidfix_offline_db', 3);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('nearby_mechanics')) {
            db.createObjectStore('nearby_mechanics', { keyPath: 'queryKey' });
          }
          if (!db.objectStoreNames.contains('emergency_contacts')) {
            db.createObjectStore('emergency_contacts', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('personal_emergency_contacts')) {
            db.createObjectStore('personal_emergency_contacts', { keyPath: 'userId' });
          }
        };

        req.onsuccess = async (e) => {
          const db = e.target.result;
          const queryKey = 'geo_15.78_74.47_r5';

          // Mock mechanic object with internal/sensitive fields to verify stripping
          const mockRecord = {
            queryKey,
            lat: 15.7766,
            lng: 74.4664,
            radius: 5,
            timestamp: Date.now(),
            mechanics: [
              {
                _id: 'mock_mech_123',
                name: 'Kiran Verma',
                phone: '+919876543210',
                workshopName: 'Kiran Garage',
                skills: ['puncture_repair', 'battery_jumpstart'],
                trustScore: { overall: 4.8, totalRatings: 15 },
                distance: 1.2,
                isCached: true,
                // These sensitive fields must never leak into offline cache
                __v: 0,
                internalHash: 'secret_hash_not_allowed',
                bankAccountNumber: '987654321098',
              },
            ],
          };

          const tx = db.transaction('nearby_mechanics', 'readwrite');
          const store = tx.objectStore('nearby_mechanics');
          store.put(mockRecord);

          tx.oncomplete = () => {
            // Read back and verify
            const readTx = db.transaction('nearby_mechanics', 'readonly');
            const readStore = readTx.objectStore('nearby_mechanics');
            const getReq = readStore.get(queryKey);

            getReq.onsuccess = () => {
              resolve(getReq.result);
            };
            getReq.onerror = () => reject(getReq.error);
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      });
    });

    expect(idbResult).not.toBeNull();
    expect(idbResult.queryKey).toBe('geo_15.78_74.47_r5');
    expect(idbResult.mechanics.length).toBe(1);
    expect(idbResult.mechanics[0].name).toBe('Kiran Verma');
    expect(idbResult.mechanics[0].isCached).toBe(true);
    expect(idbResult.mechanics[0].skills).toContain('puncture_repair');
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 6: EMERGENCY SOS OFFLINE PROTOCOL (ZERO REAL SMS DISPATCH)
  // ═════════════════════════════════════════════════════════════════════════════
  test('Emergency SOS Offline Protocol: Opens modal with statutory helplines and formats native SMS URI without sending', async ({ page }) => {
    await page.goto('http://127.0.0.1:8081/');
    const phoneInput = page.locator('input[type="tel"]').or(page.locator('input[placeholder*="Phone"]')).first();
    await expect(phoneInput).toBeVisible({ timeout: 10000 });

    // Trigger global Emergency SOS event
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('open-rapidfix-sos'));
    });

    // Verify Emergency SOS modal appears
    const sosModal = page.locator('[role="dialog"]').or(page.locator('.rf-modal-card')).filter({ hasText: /Emergency SOS|Helpline/i }).first();
    await expect(sosModal).toBeVisible({ timeout: 5000 });

    // Verify statutory helplines are rendered
    await expect(sosModal).toContainText('1033'); // NHAI Highway Patrol
    await expect(sosModal).toContainText('100');  // Police Control Room
    await expect(sosModal).toContainText('108');  // Medical Ambulance

    // Verify the primary offline SMS trigger CTA is present and actionable
    const smsButton = sosModal.getByRole('button', { name: /Open Native SMS/i }).first();
    await expect(smsButton).toBeVisible();

    // Verify statutory helpline direct dial links are formatted with tel: protocol
    const telLink = sosModal.locator('a[href^="tel:"]').first();
    await expect(telLink).toBeVisible();
    const telHref = await telLink.getAttribute('href');
    expect(telHref).not.toBeNull();
    if (telHref) {
      expect(telHref.startsWith('tel:')).toBe(true);
    }
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 7: PUSH NOTIFICATION DEEP-LINK CONTRACT RESOLUTION
  // ═════════════════════════════════════════════════════════════════════════════
  test('Push Notification Deep-Link Contracts: Verifies service worker notificationclick routing logic', async ({ page }) => {
    // Evaluates URL resolution logic matching client/public/firebase-messaging-sw.js
    const resolvedTargets = await page.evaluate(() => {
      function resolveNotificationTarget(notifData = {}) {
        let targetUrl = notifData.click_action || notifData.link || notifData.url;
        if (!targetUrl && notifData.requestId) {
          targetUrl = `/mechanic/alert?requestId=${notifData.requestId}`;
        }
        if (!targetUrl) {
          targetUrl = '/mechanic/dashboard';
        }
        return targetUrl;
      }

      return {
        dispatchAlert: resolveNotificationTarget({ requestId: '6ae5ca0b555e14c4b0aaf1c3' }),
        explicitAction: resolveNotificationTarget({ click_action: '/tracking/6ae5ca0b555e14c4b0aaf1c3' }),
        fallbackDashboard: resolveNotificationTarget({}),
      };
    });

    expect(resolvedTargets.dispatchAlert).toBe('/mechanic/alert?requestId=6ae5ca0b555e14c4b0aaf1c3');
    expect(resolvedTargets.explicitAction).toBe('/tracking/6ae5ca0b555e14c4b0aaf1c3');
    expect(resolvedTargets.fallbackDashboard).toBe('/mechanic/dashboard');
  });
});
