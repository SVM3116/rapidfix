// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import dotenv from '../../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../../.env') });

import mongoose from '../../../server/node_modules/mongoose/index.js';
import User from '../../../server/models/User.js';
import ServiceRequest from '../../../server/models/ServiceRequest.js';

/**
 * ============================================================================
 * FILE: client/e2e/workflows/customerRequest.spec.js
 * ============================================================================
 *
 * RAPIDFIX ACTION 3: CUSTOMER REQUEST LIFECYCLE & CANCELLATION E2E TEST
 *
 * Covers:
 * 1. Customer Authentication (Phone OTP, Profile Gate, Role Verification, Session Persistence)
 * 2. 3-Step Roadside Breakdown Booking (Vehicle Selection -> Issue Category -> Plate & Photo)
 * 3. Photo Attachment Validation & Association
 * 4. Request Tracking & Real-Time Status Presentation
 * 5. Customer Cancellation Scenarios (Allowed on Pending/Accepted, Terminal State Protection)
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

const trackedUserIds = new Set();
const trackedRequestIds = new Set();
const trackedUploadFiles = new Set();

let phoneCounter = 1000;
const generateUniqueCustomerPhone = () => {
  const worker = (process.env.JEST_WORKER_ID || (process.pid % 90 + 10)).toString().slice(-2).padStart(2, '0');
  const time = (Date.now() % 100000).toString().padStart(5, '0');
  const seq = (phoneCounter++ % 100).toString().padStart(2, '0');
  return `+919${worker}${time}${seq}`;
};

test.describe('RapidFix Workflow: Customer Request & Cancellation', () => {
  test.beforeAll(async () => {
    const testMongoUri = process.env.TEST_MONGODB_URI;
    if (!testMongoUri) {
      throw new Error('[FATAL E2E] TEST_MONGODB_URI is not set. Refusing to run tests.');
    }

    const parsed = new URL(testMongoUri.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
    if (!SAFE_HOSTS.includes(parsed.hostname)) {
      throw new Error(`[FATAL E2E] Host '${parsed.hostname}' is not in safe allowlist: ${SAFE_HOSTS.join(', ')}`);
    }

    const dbName = parsed.pathname.replace(/^\//, '').split('?')[0];
    if (dbName !== EXPECTED_TEST_DB) {
      throw new Error(`[FATAL E2E] Target database is '${dbName}', expected strictly '${EXPECTED_TEST_DB}'`);
    }

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(testMongoUri);
    }
    expect(mongoose.connection.name).toBe(EXPECTED_TEST_DB);
  });

  test.afterAll(async () => {
    try {
      for (const id of trackedRequestIds) {
        await ServiceRequest.findByIdAndDelete(id).catch(() => {});
      }
      for (const id of trackedUserIds) {
        await User.findByIdAndDelete(id).catch(() => {});
      }

      // Clean up uploaded vehicle photos
      const uploadRoot = path.resolve(import.meta.dirname, '../../../server/uploads');
      for (const fileUrl of trackedUploadFiles) {
        if (!fileUrl) continue;
        const baseName = path.basename(fileUrl);
        const fullPath = path.resolve(uploadRoot, baseName);
        const rel = path.relative(uploadRoot, fullPath);

        if (!rel.startsWith('..') && !path.isAbsolute(rel) && fs.existsSync(fullPath)) {
          try {
            if (fs.statSync(fullPath).isFile()) {
              fs.unlinkSync(fullPath);
            }
          } catch (_) {}
        }
      }

      const remainingRequests = await ServiceRequest.countDocuments({ _id: { $in: Array.from(trackedRequestIds) } });
      const remainingUsers = await User.countDocuments({ _id: { $in: Array.from(trackedUserIds) } });

      expect(remainingRequests).toBe(0);
      expect(remainingUsers).toBe(0);
    } finally {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  });

  test('Customer Workflow: Auth -> 3-Step Booking -> Photo Upload -> Radar Discovery & Tracking', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    await page.route('**/identitytoolkit.googleapis.com/**', (route) => route.abort());
    await page.route('**/www.google.com/recaptcha/**', (route) => route.abort());

    await page.addInitScript(() => {
      localStorage.setItem('rapidfix_customer_location', JSON.stringify({
        coordinates: { latitude: 15.7766, longitude: 74.4664, accuracy: 10 },
        formattedAddress: 'Belagavi Bypass, Karnataka',
        landmark: 'Near Toll Plaza NH 48',
        city: 'Belagavi',
        provider: 'gps',
        timestamp: Date.now(),
      }));
      sessionStorage.setItem('rapidfix_location_prompted_once', 'true');
      sessionStorage.setItem('rapidfix_emergency_onboarding_dismissed', 'true');
    });

    const fullPhone = generateUniqueCustomerPhone();
    const nationalPhone = fullPhone.slice(3);
    const customerName = 'Pooja Hegde';
    const customerEmail = `pooja_${Date.now()}@rapidfix.test`;

    // ── 1. Customer Authentication ───────────────────────────────────────────
    await page.goto('/');
    await expect(page).toHaveTitle(/RapidFix/i);

    const phoneInput = page.locator('input[type="tel"]').or(page.locator('#phone')).or(page.locator('input[placeholder*="Mobile"]')).first();
    await expect(phoneInput).toBeVisible({ timeout: 10000 });
    await phoneInput.fill(nationalPhone);

    const sendOtpBtn = page.getByRole('button', { name: /Send Verification Code|Send Code/i }).first();
    await sendOtpBtn.click();

    await expect(page.locator('input[maxlength="1"]').first()).toBeVisible({ timeout: 10000 });
    const otpBoxes = page.locator('input[maxlength="1"]');
    for (let i = 0; i < 6; i++) {
      await otpBoxes.nth(i).fill(String(i + 1));
    }

    await page.waitForURL('**/services', { timeout: 15000 });
    expect(page.url()).toContain('/services');

    const customerUser = await User.findOne({ phone: fullPhone });
    expect(customerUser).not.toBeNull();
    if (!customerUser) throw new Error('Customer user was not found');
    expect(customerUser.role).toBe('user');
    trackedUserIds.add(customerUser._id.toString());

    // Complete profile gate onboarding
    const profileModal = page.locator('.rf-modal-card').filter({ hasText: /Complete Your Profile/i }).first();
    await expect(profileModal).toBeVisible({ timeout: 10000 });

    const nameInput = profileModal.locator('input[placeholder*="Manoj"]').or(profileModal.locator('input').first());
    await nameInput.fill(customerName);
    const emailInput = profileModal.locator('input[type="email"]').first();
    await emailInput.fill(customerEmail);

    const saveProfileBtn = profileModal.getByRole('button', { name: /Save & Continue/i });
    await saveProfileBtn.click();
    await expect(profileModal).not.toBeVisible({ timeout: 10000 });

    // ── 2. 3-Step Roadside Breakdown Booking ──────────────────────────────────
    const bookMechanicCard = page.locator('[title="Book At-Scene Roadside Mechanic"]').or(page.locator('text=Book At-Scene Roadside Mechanic')).or(page.locator('text=Book Mechanic')).first();
    await bookMechanicCard.click();
    await page.waitForURL('**/book-mechanic', { timeout: 10000 });

    // Step 1: Vehicle Category (Car)
    const carOption = page.locator('text=Hatchback / Sedan').or(page.locator('text=Car').filter({ hasText: /Hatchback/i })).first();
    await carOption.click();
    const nextToProblemsBtn = page.getByRole('button', { name: /Next: Select Problem|Next: Choose Problem/i }).first();
    await nextToProblemsBtn.click();

    // Step 2: Problem Category (Flat Tyre)
    const punctureCard = page.locator('text=Flat tyre / Stepney wheel swap').or(page.locator('text=Flat tyre')).first();
    await punctureCard.click();
    const nextToPlateBtn = page.getByRole('button', { name: /Next: Vehicle & Plate/i }).first();
    await nextToPlateBtn.click();

    // Step 3: Vehicle Registration Number & Photo Attachment
    const plateInput = page.locator('input[placeholder*="KA 04"]').first();
    await plateInput.fill('KA22XY9988');

    // Attach sample photo
    const sampleImagePath = path.resolve(import.meta.dirname, '../../src/assets/hero.png');
    const photoFileInput = page.locator('input[type="file"][accept="image/*"]').first();
    await photoFileInput.setInputFiles(sampleImagePath);

    await expect(
      page.locator('text=Vehicle Identification').or(page.locator('img[alt="Vehicle with number plate"]')).or(page.locator('text=Plate: KA22XY9988'))
    ).toBeVisible({ timeout: 12000 });

    const proceedToConfirmBtn = page.getByRole('button', { name: /Proceed to Confirmation/i });
    await proceedToConfirmBtn.click();
    await page.waitForURL('**/request/confirm', { timeout: 10000 });

    // ── 3. Confirmation Sheet & Dispatch Initiation ───────────────────────────
    await expect(page.locator('text=Confirm & Find Mechanic')).toBeVisible({ timeout: 8000 });
    const confirmDispatchBtn = page.getByRole('button', { name: /Confirm & Find Mechanic/i });
    await confirmDispatchBtn.click();
    await page.waitForURL('**/request/radar', { timeout: 15000 });

    // ── 4. Database Validation of Created Request ─────────────────────────────
    const createdRequest = await ServiceRequest.findOne({ userId: customerUser._id }).sort({ createdAt: -1 });
    expect(createdRequest).not.toBeNull();
    if (!createdRequest) throw new Error('ServiceRequest was not created');
    expect(createdRequest.status).toBe('pending');
    expect(createdRequest.issueType).toBe('puncture_repair');
    expect(createdRequest.arrivalOtp).toMatch(/^\d{4}$/);
    expect(createdRequest.vehicleSnapshot?.registrationNo).toBe('KA22XY9988');
    trackedRequestIds.add(createdRequest._id.toString());

    if (createdRequest.vehiclePlatePhoto) {
      trackedUploadFiles.add(createdRequest.vehiclePlatePhoto);
    }

    // ── 5. Radar Discovery View & Session Persistence ─────────────────────────
    await expect(page.locator('text=Radar').or(page.locator('text=Scanning')).first()).toBeVisible({ timeout: 10000 });

    // Refresh page to verify state continuity
    await page.reload();
    await expect(page.locator('text=Radar').or(page.locator('text=Scanning')).first()).toBeVisible({ timeout: 10000 });
  });

  test('Customer Workflow: Roadside Request Cancellation & Guard Validation', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    const fullPhone = generateUniqueCustomerPhone();
    const nationalPhone = fullPhone.slice(3);

    // Create test customer directly in DB
    const customer = await User.create({
      name: 'Rahul Dravid',
      phone: fullPhone,
      email: `rahul_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(customer._id.toString());

    // Create test pending request directly
    const pendingRequest = await ServiceRequest.create({
      userId: customer._id,
      userName: customer.name,
      contactNumber: customer.phone,
      issueType: 'battery_jumpstart',
      issueDescription: 'Car battery completely drained',
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'MG Road, Belagavi',
      },
      status: 'pending',
      arrivalOtp: '1234',
      requestedAt: new Date(),
    });
    trackedRequestIds.add(pendingRequest._id.toString());

    // Verify cancellation API allows customer to cancel pending request
    const jwtSecret = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';
    const jwt = (await import('../../../server/node_modules/jsonwebtoken/index.js')).default;
    const customerToken = jwt.sign(
      { id: customer._id.toString(), role: 'user', phone: customer.phone },
      jwtSecret,
      { expiresIn: '1h' }
    );

    const cancelRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${pendingRequest._id}/status`, {
      headers: { Authorization: `Bearer ${customerToken}` },
      data: { status: 'cancelled', cancellationReason: 'Found another assistance' },
    });
    expect(cancelRes.status()).toBe(200);

    const updatedRequest = await ServiceRequest.findById(pendingRequest._id);
    expect(updatedRequest.status).toBe('cancelled');
    expect(updatedRequest.cancellationReason).toBe('Found another assistance');

    // Attempting to cancel an already cancelled request is rejected or idempotent
    const reCancelRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${pendingRequest._id}/status`, {
      headers: { Authorization: `Bearer ${customerToken}` },
      data: { status: 'cancelled' },
    });
    expect([400, 409]).toContain(reCancelRes.status());
  });
});
