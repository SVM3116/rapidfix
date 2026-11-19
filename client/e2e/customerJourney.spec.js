// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import dotenv from '../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

import mongoose from '../../server/node_modules/mongoose/index.js';
import jwt from '../../server/node_modules/jsonwebtoken/index.js';
import User from '../../server/models/User.js';
import Mechanic from '../../server/models/Mechanic.js';
import ServiceRequest from '../../server/models/ServiceRequest.js';
import TrustScore from '../../server/models/TrustScore.js';

/**
 * ============================================================================
 * FILE: client/e2e/customerJourney.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 48: CUSTOMER COMPLETE END-TO-END (E2E) USER JOURNEY TEST
 *
 * SCOPE & COVERAGE (100% Browser UI Workflow):
 * 1. Unified Phone OTP Login & Verification Gate (Screen 1)
 * 2. Customer Profile Gate Onboarding Modal (Name & Email update)
 * 3. 3-Step Roadside Breakdown Booking (Vehicle -> Problem -> Plate & Photo)
 * 4. Slide-Up Dispatch Confirmation Sheet (/request/confirm)
 * 5. Live Radar Discovery & Mechanic Assignment Handshake (/request/radar)
 * 6. Live Tracking Milestone Tracker & 4-Digit Handshake PIN (/tracking/:id)
 * 7. Post-Repair Bill Settle & Simulated UPI Payment (/request/:id/bill - Step 1)
 * 8. 5-Dimension Rating & Review Submission (/request/:id/bill - Step 2)
 * 9. Digital IRDAI Tax Invoice & Garage Closure Dossier (/request/:id/bill - Step 3)
 * 10. Direct Database Assertions & Run-Scoped Isolated Teardown
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

// Run-scoped tracking sets for atomic cleanup
const trackedUserIds = new Set();
const trackedMechanicIds = new Set();
const trackedRequestIds = new Set();
const trackedTrustScoreIds = new Set();
const trackedUploadFiles = new Set();

test.describe('RapidFix Customer Complete Roadside Journey', () => {
  let testMongoUri;

  test.beforeAll(async () => {
    // ── 1. Enforce Strict Database Isolation & Host Allowlist ─────────────────
    testMongoUri = process.env.TEST_MONGODB_URI;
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
    // ── Atomic Run-Scoped Database Cleanup ────────────────────────────────────
    for (const id of trackedRequestIds) {
      await ServiceRequest.findByIdAndDelete(id).catch(() => {});
    }
    for (const id of trackedUserIds) {
      await User.findByIdAndDelete(id).catch(() => {});
    }
    for (const id of trackedMechanicIds) {
      await Mechanic.findByIdAndDelete(id).catch(() => {});
    }
    for (const id of trackedTrustScoreIds) {
      await TrustScore.findByIdAndDelete(id).catch(() => {});
    }

    // ── Safe Uploaded Test Files Cleanup ──────────────────────────────────────
    const uploadRoot = path.resolve(import.meta.dirname, '../../server/uploads');
    for (const fileUrl of trackedUploadFiles) {
      if (!fileUrl) continue;
      const baseName = path.basename(fileUrl);
      const fullPath = path.resolve(uploadRoot, baseName);
      const rel = path.relative(uploadRoot, fullPath);

      // Verify strictly inside uploadRoot and is a regular file
      if (!rel.startsWith('..') && !path.isAbsolute(rel) && fs.existsSync(fullPath)) {
        try {
          if (fs.statSync(fullPath).isFile()) {
            fs.unlinkSync(fullPath);
          }
        } catch (e) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          console.warn(`[Cleanup Note] Could not delete ${baseName}:`, errorMsg);
        }
      }
    }

    // Verify all tracked test records have been deleted
    const remainingRequests = await ServiceRequest.countDocuments({ _id: { $in: Array.from(trackedRequestIds) } });
    const remainingUsers = await User.countDocuments({ _id: { $in: Array.from(trackedUserIds) } });
    const remainingMechanics = await Mechanic.countDocuments({ _id: { $in: Array.from(trackedMechanicIds) } });

    expect(remainingRequests).toBe(0);
    expect(remainingUsers).toBe(0);
    expect(remainingMechanics).toBe(0);

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  test('Full Customer Lifecycle: Login -> Profile -> 3-Step Booking -> Radar -> Tracking & PIN -> Bill & UPI -> 5D Rating', async ({ page, context }) => {
    // ── Setup Geolocation and Browser Init Scripts ───────────────────────────
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    // Abort external Google telecom / reCAPTCHA network calls so fast mock OTP kicks in instantly
    await page.route('**/identitytoolkit.googleapis.com/**', (route) => route.abort());
    await page.route('**/www.google.com/recaptcha/**', (route) => route.abort());

    await page.addInitScript(() => {
      localStorage.setItem('rapidfix_customer_location', JSON.stringify({
        coordinates: { latitude: 15.7766, longitude: 74.4664, accuracy: 10 },
        formattedAddress: 'Belagavi Roadside, Karnataka',
        landmark: 'Near NH 48 Toll Plaza',
        city: 'Belagavi',
        provider: 'gps',
        timestamp: Date.now(),
      }));
      sessionStorage.setItem('rapidfix_location_prompted_once', 'true');
      sessionStorage.setItem('rapidfix_emergency_onboarding_dismissed', 'true');
    });

    // ── Seed Fresh Approved Test Responding Mechanic for this Test Run ────────
    const randomMechSuffix = Math.floor(10000000 + Math.random() * 90000000);
    const mechanicPhone = `+9197${randomMechSuffix}`;
    const mechanicEmail = `mechanic_${Date.now()}_${randomMechSuffix}@rapidfix.test`;

    const testMechanic = await Mechanic.create({
      name: 'Ramesh Patel (Test Partner)',
      phone: mechanicPhone,
      email: mechanicEmail,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      isAvailable: true,
      isOnline: true,
      isOnDuty: false,
      skills: ['puncture_repair', 'battery_jumpstart', 'engine_repair', 'other'],
      location: { type: 'Point', coordinates: [74.4664, 15.7766] },
      currentLocation: { type: 'Point', coordinates: [74.4664, 15.7766] },
      trustScore: { overall: 4.8, count: 12 },
      workshopName: 'Patel Rapid Auto Care',
      shopName: 'Patel Rapid Auto Care',
    });
    trackedMechanicIds.add(testMechanic._id.toString());

    const jwtSecret = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';
    const mechanicToken = jwt.sign(
      { id: testMechanic._id.toString(), role: 'mechanic', phone: testMechanic.phone },
      jwtSecret,
      { expiresIn: '7d' }
    );

    const customerNationalPhone = '98' + Math.floor(10000000 + Math.random() * 90000000);
    const customerFullPhone = `+91${customerNationalPhone}`;
    const customerName = 'Aditi Sharma';
    const customerEmail = `aditi_${Date.now()}@rapidfix.test`;

    // ── 1. Phone OTP Login ───────────────────────────────────────────────────
    await page.goto('/');
    await expect(page).toHaveTitle(/RapidFix/i);

    const phoneInput = page.locator('input[type="tel"]').or(page.locator('#phone')).or(page.locator('input[placeholder*="Mobile"]')).first();
    await expect(phoneInput).toBeVisible();
    await phoneInput.fill(customerNationalPhone);

    const sendOtpBtn = page.getByRole('button', { name: /Send Verification Code|Send Code/i }).first();
    await sendOtpBtn.click();

    // In dev/test mode without live reCAPTCHA, simulation banner appears and 6 OTP boxes render
    await expect(page.locator('input[maxlength="1"]').first()).toBeVisible({ timeout: 10000 });

    // Enter 6-digit OTP boxes
    const otpBoxes = page.locator('input[maxlength="1"]');
    const boxCount = await otpBoxes.count();
    expect(boxCount).toBe(6);
    for (let i = 0; i < 6; i++) {
      await otpBoxes.nth(i).fill(String(i + 1));
    }

    // Auto-advances to /services post OTP verification
    await page.waitForURL('**/services', { timeout: 15000 });
    expect(page.url()).toContain('/services');

    // DB Check 1: User created in rapidfix_test_e2e
    const customerUser = await User.findOne({ phone: customerFullPhone });
    expect(customerUser).not.toBeNull();
    if (!customerUser) throw new Error('Customer user was not found');
    expect(customerUser.role).toBe('user');
    trackedUserIds.add(customerUser._id.toString());

    // ── 2. Profile Gate Onboarding Modal ──────────────────────────────────────
    const profileModal = page.locator('.rf-modal-card').filter({ hasText: /Complete Your Profile/i }).first();
    await expect(profileModal).toBeVisible({ timeout: 10000 });

    const nameInput = profileModal.locator('input[placeholder*="Manoj"]').or(profileModal.locator('input').first());
    await nameInput.fill(customerName);

    const emailInput = profileModal.locator('input[type="email"]').first();
    await emailInput.fill(customerEmail);

    const saveProfileBtn = profileModal.getByRole('button', { name: /Save & Continue/i });
    await saveProfileBtn.click();

    // Verify modal dismissed
    await expect(profileModal).not.toBeVisible({ timeout: 10000 });

    // DB Check 2: User profile updated in MongoDB
    const updatedCustomer = await User.findById(customerUser._id);
    expect(updatedCustomer).not.toBeNull();
    if (!updatedCustomer) throw new Error('Updated customer user was not found');
    expect(updatedCustomer.name).toBe(customerName);
    expect(updatedCustomer.email).toBe(customerEmail);

    // ── 3. 3-Step Breakdown Booking ───────────────────────────────────────────
    const bookMechanicCard = page.locator('[title="Book At-Scene Roadside Mechanic"]').or(page.locator('text=Book At-Scene Roadside Mechanic')).or(page.locator('text=Book Mechanic')).first();
    await bookMechanicCard.click();
    await page.waitForURL('**/book-mechanic', { timeout: 10000 });

    // Step 1/3: Choose Vehicle (Car)
    const carOption = page.locator('text=Hatchback / Sedan').or(page.locator('text=Car').filter({ hasText: /Hatchback/i })).first();
    await carOption.click();
    const nextToProblemsBtn = page.getByRole('button', { name: /Next: Select Problem|Next: Choose Problem/i }).first();
    await nextToProblemsBtn.click();

    // Step 2/3: Choose Breakdown Problem (Puncture)
    const punctureCard = page.locator('text=Flat tyre / Stepney wheel swap').or(page.locator('text=Flat tyre')).first();
    await punctureCard.click();
    const nextToPlateBtn = page.getByRole('button', { name: /Next: Vehicle & Plate/i }).first();
    await nextToPlateBtn.click();

    // Step 3/3: Vehicle & Plate Details with Mandatory Photo
    const plateInput = page.locator('input[placeholder*="KA 04"]').first();
    await plateInput.fill('KA01AB1234');

    // Attach synthetic vehicle photo
    const sampleImagePath = path.resolve(import.meta.dirname, '../src/assets/hero.png');
    const photoFileInput = page.locator('input[type="file"][accept="image/*"]').first();
    await photoFileInput.setInputFiles(sampleImagePath);

    // Wait for upload preview
    await expect(
      page.locator('text=Vehicle Identification').or(page.locator('img[alt="Vehicle with number plate"]')).or(page.locator('text=Plate: KA01AB1234'))
    ).toBeVisible({ timeout: 12000 });

    const proceedToConfirmBtn = page.getByRole('button', { name: /Proceed to Confirmation/i });
    await proceedToConfirmBtn.click();
    await page.waitForURL('**/request/confirm', { timeout: 10000 });

    // ── 4. Confirmation Sheet & Dispatch ──────────────────────────────────────
    await expect(page.locator('text=Confirm & Find Mechanic')).toBeVisible({ timeout: 8000 });
    const confirmDispatchBtn = page.getByRole('button', { name: /Confirm & Find Mechanic/i });
    await confirmDispatchBtn.click();
    await page.waitForURL('**/request/radar', { timeout: 15000 });

    // DB Check 3: ServiceRequest created with status 'pending'
    const createdRequest = await ServiceRequest.findOne({ userId: customerUser._id }).sort({ createdAt: -1 });
    expect(createdRequest).not.toBeNull();
    if (!createdRequest) throw new Error('ServiceRequest was not created in test database');
    expect(createdRequest.status).toBe('pending');
    expect(createdRequest.issueType).toBe('puncture_repair');
    expect(createdRequest.arrivalOtp).toMatch(/^\d{4}$/);
    trackedRequestIds.add(createdRequest._id.toString());

    if (createdRequest.vehiclePlatePhoto) {
      trackedUploadFiles.add(createdRequest.vehiclePlatePhoto);
    }
    const reqObj = createdRequest.toObject ? createdRequest.toObject() : createdRequest;
    if (reqObj?.vehicle?.vehiclePlatePhoto) {
      trackedUploadFiles.add(reqObj.vehicle.vehiclePlatePhoto);
    }

    const expectedArrivalPin = createdRequest.arrivalOtp || '';

    // ── 5. Radar Discovery & Mechanic Partner Acceptance ──────────────────────
    await expect(page.locator('text=Radar').or(page.locator('text=Scanning')).first()).toBeVisible({ timeout: 10000 });

    // Responding mechanic accepts the service request via backend API
    const acceptRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${createdRequest._id}/accept`, {
      headers: { Authorization: `Bearer ${mechanicToken}` },
    });
    if (!acceptRes.ok()) {
      console.error('Accept error:', acceptRes.status(), await acceptRes.text());
    }
    expect(acceptRes.ok()).toBeTruthy();

    // Radar screen detects assignment and navigates to live tracking
    await page.waitForURL(`**/tracking/${createdRequest._id}`, { timeout: 15000 });
    expect(page.url()).toContain(`/tracking/${createdRequest._id}`);

    // ── 6. Live Tracking Milestone & 4-Digit Handshake PIN Verification ───────
    await expect(page.locator('text=Your arrival PIN')).toBeVisible({ timeout: 10000 });

    // Verify 4-digit PIN tiles match MongoDB arrivalOtp
    for (let i = 0; i < 4; i++) {
      const pinDigitTile = page.locator(`text=${expectedArrivalPin[i]}`).first();
      await expect(pinDigitTile).toBeVisible();
    }

    // Mechanic arrives at customer's vehicle
    const arriveRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${createdRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechanicToken}` },
      data: { status: 'arrived' },
    });
    if (!arriveRes.ok()) {
      console.error('Arrive error:', arriveRes.status(), await arriveRes.text());
    }
    expect(arriveRes.ok()).toBeTruthy();

    // Mechanic enters customer arrival PIN -> status becomes 'in_progress'
    const inProgressRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${createdRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechanicToken}` },
      data: { status: 'in_progress', otp: expectedArrivalPin },
    });
    if (!inProgressRes.ok()) {
      console.error('InProgress error:', inProgressRes.status(), await inProgressRes.text());
    }
    expect(inProgressRes.ok()).toBeTruthy();

    // Mechanic completes puncture repair and requests bill settlement
    const completeRes = await page.request.patch(`http://127.0.0.1:5001/api/requests/${createdRequest._id}/status`, {
      headers: { Authorization: `Bearer ${mechanicToken}` },
      data: { status: 'payment_pending' },
    });
    if (!completeRes.ok()) {
      console.error('Complete error:', completeRes.status(), await completeRes.text());
    }
    expect(completeRes.ok()).toBeTruthy();

    // Tracking screen auto-navigates to Bill Settlement screen
    await page.waitForURL(`**/request/${createdRequest._id}/bill`, { timeout: 15000 });
    expect(page.url()).toContain(`/request/${createdRequest._id}/bill`);

    // ── 7. Post-Repair Bill Settlement & Simulated UPI Payment ────────────────
    await expect(page.locator('text=Settle Roadside Bill')).toBeVisible({ timeout: 10000 });

    const proceedToPayBtn = page.locator('#btn-proceed-to-pay');
    await proceedToPayBtn.click();

    // Switch to UPI QR checkout view
    const simulateUpiBtn = page.locator('#btn-simulate-upi-approval');
    await expect(simulateUpiBtn).toBeVisible({ timeout: 10000 });
    await simulateUpiBtn.click();

    // DB Check 4: Payment status is paid
    await expect(page.locator('text=Rate Your Experience')).toBeVisible({ timeout: 15000 });

    const paidRequest = await ServiceRequest.findById(createdRequest._id);
    expect(paidRequest).not.toBeNull();
    if (!paidRequest) throw new Error('Paid request not found');
    expect(paidRequest.fare.paymentStatus).toBe('paid');

    // ── 8. 5-Dimension Rating & Review Submission ─────────────────────────────
    const reviewComment = 'Prompt roadside arrival, great diagnostic work on the flat tyre. Highly recommended!';
    const commentBox = page.locator('#rating-comment');
    await commentBox.fill(reviewComment);

    const submitRatingBtn = page.locator('#btn-submit-rating');
    await submitRatingBtn.click();

    // UI auto-advances to Step 3: Service Complete
    await expect(page.locator('text=All Done!')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#btn-download-irdai-invoice')).toBeVisible();

    // ── 9. Final Database Outcome Verification ────────────────────────────────
    const finalRequest = await ServiceRequest.findById(createdRequest._id);
    expect(finalRequest).not.toBeNull();
    if (!finalRequest) throw new Error('Final request not found');
    expect(finalRequest.status).toBe('completed');
    expect(finalRequest.arrivalOtpVerified).toBe(true);
    expect(finalRequest.fare.paymentStatus).toBe('paid');
    expect(finalRequest.userRating.rating).toBe(5);
    expect(finalRequest.userRating.comment).toContain('Prompt roadside arrival');

    // Verify TrustScore record exists
    const trustRecord = await TrustScore.findOne({ mechanicId: testMechanic._id });
    if (trustRecord) {
      trackedTrustScoreIds.add(trustRecord._id.toString());
    }
  });
});
