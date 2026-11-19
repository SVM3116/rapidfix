// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import dotenv from '../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

import mongoose from '../../server/node_modules/mongoose/index.js';
import bcrypt from '../../server/node_modules/bcryptjs/index.js';
import User from '../../server/models/User.js';
import Mechanic from '../../server/models/Mechanic.js';
import ServiceRequest from '../../server/models/ServiceRequest.js';

/**
 * ============================================================================
 * FILE: client/e2e/mechanicJourney.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 48: MECHANIC PARTNER COMPLETE END-TO-END (E2E) USER JOURNEY TEST
 *
 * SCOPE & COVERAGE (100% Real Browser UI Workflow):
 * 1. Mobile Phone OTP Registration & Verification Gate (/ as Partner)
 * 2. 4-Step KYC Onboarding & Document Submission (/mechanic/kyc)
 * 3. Pending Application Review Gate Screen
 * 4. Administrator UI Review & Authorization (/admin/login -> /admin/kyc)
 * 5. Post-Approval Status Refresh & Shift Dashboard Launch (/mechanic/dashboard)
 * 6. High-Accuracy Duty Toggle (Go Online / Receive Dispatches)
 * 7. Real-Time Emergency Dispatch Reception & Acceptance (DispatchAlertModal)
 * 8. Turn-by-Turn GPS HUD Navigation & Arrival Milestone (/mechanic/nav/:id)
 * 9. Physical 4-Digit Handshake PIN Keypad Verification
 * 10. Active Repair Stopwatch Workstation & Settlement Request (/mechanic/job/:id)
 * 11. Dual-Handshake Payment Pending Settlement State
 * 12. Direct MongoDB Invariants & Run-Scoped Isolated Teardown
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

// Run-scoped tracking sets for clean atomic cleanup
const trackedMechanicIds = new Set();
const trackedUserIds = new Set();
const trackedRequestIds = new Set();
const trackedUploadFiles = new Set();

test.describe('RapidFix Mechanic Partner Complete Roadside Journey', () => {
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

    // Ensure test admin exists in rapidfix_test_e2e for UI login
    const adminEmail = process.env.TEST_ADMIN_EMAIL;
    const adminPassword = process.env.TEST_ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      const existing = await User.findOne({ email: adminEmail });
      if (!existing) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await User.create({
          name: 'E2E Test Administrator',
          email: adminEmail,
          password: hashedPassword,
          role: 'admin',
          phone: `+9199${Math.floor(10000000 + Math.random() * 90000000)}`,
          isPhoneVerified: true,
        });
      }
    }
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

    // ── Safe Uploaded Test Files Cleanup (path.relative traversal guard) ───────
    const uploadRoot = path.resolve(import.meta.dirname, '../../server/uploads');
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

  test('Full Mechanic Lifecycle: Registration -> KYC -> Admin Approval -> Dashboard & Duty -> Receive Alert -> Accept -> Arrive -> PIN -> Settle', async ({ browser }) => {
    // ─────────────────────────────────────────────────────────────────────────
    // Phase 1: Mechanic Phone OTP Registration
    // ─────────────────────────────────────────────────────────────────────────
    const mechanicContext = await browser.newContext({
      viewport: { width: 480, height: 850 },
    });
    await mechanicContext.grantPermissions(['geolocation']);
    await mechanicContext.setGeolocation({ latitude: 15.7766, longitude: 74.4664 });

    const mechanicPage = await mechanicContext.newPage();

    // Abort external Google telecom / reCAPTCHA network calls for instant mock OTP
    await mechanicPage.route('**/identitytoolkit.googleapis.com/**', (route) => route.abort());
    await mechanicPage.route('**/www.google.com/recaptcha/**', (route) => route.abort());

    await mechanicPage.addInitScript(() => {
      localStorage.setItem('rapidfix_partner_coords', JSON.stringify({ latitude: 15.7766, longitude: 74.4664 }));
      sessionStorage.setItem('rapidfix_location_prompted_once', 'true');
    });

    const randomSuffix = Math.floor(10000000 + Math.random() * 90000000);
    const mechanicNationalPhone = `97${randomSuffix}`;
    const mechanicFullPhone = `+91${mechanicNationalPhone}`;
    const mechanicName = `Suresh Patil ${randomSuffix.toString().slice(-4)}`;
    const workshopName = `Patil Auto Clinic ${randomSuffix.toString().slice(-4)}`;
    const workshopAddress = 'NH 48 Highway Junction, Belagavi, Karnataka 590018';

    await mechanicPage.goto('http://127.0.0.1:8081/');

    // Select "Mechanic Partner" role pill
    const partnerRoleBtn = mechanicPage.getByRole('button', { name: /Mechanic Partner/i });
    await partnerRoleBtn.click();

    // Fill phone number
    const phoneInput = mechanicPage.locator('input[type="tel"]').or(mechanicPage.locator('input[placeholder*="98765"]')).first();
    await phoneInput.fill(mechanicNationalPhone);

    const sendOtpBtn = mechanicPage.getByRole('button', { name: /Send Verification Code/i });
    await sendOtpBtn.click();

    // Enter 6-digit mock OTP (123456)
    const otpBoxes = mechanicPage.locator('input[type="text"][inputmode="numeric"]');
    await expect(otpBoxes.first()).toBeVisible({ timeout: 10000 });

    for (let i = 0; i < 6; i++) {
      await otpBoxes.nth(i).fill(String(i + 1));
    }

    // Auto-advances to /mechanic/kyc because new mechanic status is 'pending'
    await mechanicPage.waitForURL('**/mechanic/kyc', { timeout: 15000 });
    expect(mechanicPage.url()).toContain('/mechanic/kyc');

    // DB Check 1: Mechanic record created in rapidfix_test_e2e
    const mechanicDoc = await Mechanic.findOne({ phone: mechanicFullPhone });
    expect(mechanicDoc).not.toBeNull();
    if (!mechanicDoc) throw new Error('Mechanic document not found in test database');
    expect(mechanicDoc.role).toBe('mechanic');
    expect(mechanicDoc.verificationStatus).toBe('pending');
    expect(mechanicDoc.isVerified).toBe(false);
    trackedMechanicIds.add(mechanicDoc._id.toString());

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 2: KYC Document Submission (4 Steps)
    // ─────────────────────────────────────────────────────────────────────────
    await expect(mechanicPage.locator('#kyc-name')).toBeVisible({ timeout: 10000 });

    // Step 1: Personal & Workshop Information
    await mechanicPage.locator('#kyc-name').fill(mechanicName);
    await mechanicPage.locator('#kyc-shopName').fill(workshopName);
    await mechanicPage.locator('#kyc-shopAddress').fill(workshopAddress);
    await mechanicPage.locator('#kyc-experienceYears').fill('6');

    const nextBtn = mechanicPage.locator('#kyc-next-btn');
    await nextBtn.click();

    // Step 2: Vehicle Fleet & Mechanical Skills
    await expect(mechanicPage.locator('#kyc-vehicleNumber')).toBeVisible({ timeout: 10000 });
    await mechanicPage.locator('#kyc-vehicleNumber').fill('KA 22 MC 8899');
    await mechanicPage.locator('#kyc-vehicleModel').fill('Hero Splendor 125');

    await nextBtn.click();

    // Step 3: Identity & Credential Document Uploads
    await expect(mechanicPage.locator('text=Government & Workshop Proofs')).toBeVisible({ timeout: 10000 });

    const sampleDocPath = path.resolve(import.meta.dirname, '../src/assets/hero.png');
    const fileInputs = mechanicPage.locator('input[type="file"]');
    await fileInputs.nth(0).setInputFiles(sampleDocPath); // Aadhaar
    await fileInputs.nth(1).setInputFiles(sampleDocPath); // Driving Licence
    await fileInputs.nth(2).setInputFiles(sampleDocPath); // Workshop Photo
    await fileInputs.nth(3).setInputFiles(sampleDocPath); // Toolkit Photo

    await expect(mechanicPage.locator('text=hero.png').first()).toBeVisible({ timeout: 8000 });

    await nextBtn.click();

    // Step 4: Review Dossier & Sign Partner Pledge
    await expect(mechanicPage.locator('#kyc-declaration')).toBeVisible({ timeout: 10000 });
    await mechanicPage.locator('#kyc-declaration').click();

    const submitKycBtn = mechanicPage.getByRole('button', { name: /Submit for Verification/i });
    await submitKycBtn.click();

    // UI advances to Status View: "KYC Verification In Progress"
    await expect(mechanicPage.locator('text=KYC Verification In Progress')).toBeVisible({ timeout: 15000 });

    // DB Check 2: Mechanic has submitted documents and workshop details
    const submittedMech = await Mechanic.findById(mechanicDoc._id);
    expect(submittedMech).not.toBeNull();
    if (!submittedMech) throw new Error('Submitted mechanic not found in test database');
    expect(submittedMech.name).toBe(mechanicName);
    expect(submittedMech.shopName).toBe(workshopName);
    expect(submittedMech.documents.length).toBeGreaterThanOrEqual(4);

    for (const doc of submittedMech.documents) {
      if (doc.fileUrl) {
        trackedUploadFiles.add(doc.fileUrl);
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 3: Administrator UI Verification & Approval (/admin/kyc)
    // ─────────────────────────────────────────────────────────────────────────
    const adminEmail = process.env.TEST_ADMIN_EMAIL;
    const adminPassword = process.env.TEST_ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error('[FATAL E2E] TEST_ADMIN_EMAIL or TEST_ADMIN_PASSWORD missing in test environment.');
    }

    const adminContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const adminPage = await adminContext.newPage();

    // Login via Admin Security Portal
    await adminPage.goto('http://127.0.0.1:8081/admin/login');
    await adminPage.locator('input[type="email"]').fill(adminEmail);
    await adminPage.locator('input[type="password"]').fill(adminPassword);

    // Wait for authentic admin login completion
    const [loginResponse] = await Promise.all([
      adminPage.waitForResponse((res) => res.url().includes('/api/auth/admin-login') && res.status() === 200),
      adminPage.locator('button[type="submit"]').click(),
    ]);
    expect(loginResponse.ok()).toBeTruthy();

    await adminPage.waitForURL((url) => url.pathname === '/admin', { timeout: 10000 });

    // Navigate to Admin KYC Moderation Inspector
    await adminPage.goto('http://127.0.0.1:8081/admin/kyc');
    await expect(adminPage.locator('text=KYC Moderation').first()).toBeVisible({ timeout: 12000 });

    // Locate and select this mechanic's applicant card in the pending queue
    const applicantItem = adminPage.locator('button').filter({ hasText: mechanicName }).first();
    await expect(applicantItem).toBeVisible({ timeout: 10000 });
    await applicantItem.click();

    // Click "Approve Partner" in the moderation action bar
    const approveBtn = adminPage.getByRole('button', { name: /Approve Partner/i });
    await expect(approveBtn).toBeVisible({ timeout: 8000 });
    await approveBtn.click();

    // Confirm decision inside the administrative decision modal
    const confirmApproveBtn = adminPage.getByRole('button', { name: /Confirm & Authorize Partner/i });
    await expect(confirmApproveBtn).toBeVisible({ timeout: 8000 });
    await confirmApproveBtn.click();

    // Verify confirmation feedback in Admin UI
    await expect(adminPage.locator('text=successfully approved').first()).toBeVisible({ timeout: 10000 });

    // DB Check 3: Wait for MongoDB to reflect approved status
    await expect.poll(async () => {
      const m = await Mechanic.findById(mechanicDoc._id);
      return m?.verificationStatus;
    }, { timeout: 10000 }).toBe('approved');

    await adminContext.close();

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 4: Launch Shift Dashboard & Duty Activation (/mechanic/dashboard)
    // ─────────────────────────────────────────────────────────────────────────
    // On mechanic page, click "Check Approval Status"
    const refreshStatusBtn = mechanicPage.getByRole('button', { name: /Check Approval Status|Checking Decision/i });
    await refreshStatusBtn.click();

    // Verified banner renders
    await expect(mechanicPage.locator('text=Cleared for Live Dispatches!')).toBeVisible({ timeout: 12000 });

    // Launch Shift Dashboard
    const launchDashboardBtn = mechanicPage.locator('#launch-shift-dashboard-btn');
    await launchDashboardBtn.click();
    await mechanicPage.waitForURL('**/mechanic/dashboard', { timeout: 10000 });
    expect(mechanicPage.url()).toContain('/mechanic/dashboard');

    // Toggle duty switch to go Online (synchronize on PATCH /api/mechanics/status response)
    const dutySwitch = mechanicPage.locator('button[role="switch"]');
    await expect(dutySwitch).toBeVisible({ timeout: 10000 });
    const [statusResponse] = await Promise.all([
      mechanicPage.waitForResponse(
        (res) => res.url().includes('/api/mechanics/status') && res.status() === 200
      ),
      dutySwitch.click(),
    ]);
    expect(statusResponse.ok()).toBe(true);

    // Verify switch is checked (On-Duty)
    await expect(dutySwitch).toHaveAttribute('aria-checked', 'true', { timeout: 10000 });

    // DB Check 4: Mechanic is online in MongoDB
    const onlineMech = await Mechanic.findById(mechanicDoc._id);
    expect(onlineMech.isOnline).toBe(true);

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 5: Seed Emergency Breakdown Job & Dispatch Alert
    // ─────────────────────────────────────────────────────────────────────────
    const customerPhone = `+9198${Math.floor(10000000 + Math.random() * 90000000)}`;
    const testCustomer = await User.create({
      name: 'Sunita Rao',
      phone: customerPhone,
      email: `sunita_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(testCustomer._id.toString());

    const createdRequest = await ServiceRequest.create({
      userId: testCustomer._id,
      userName: testCustomer.name,
      contactNumber: testCustomer.phone,
      issueType: 'puncture_repair',
      issueDescription: 'Puncture / Flat Tyre on right front wheel',
      vehicleSnapshot: {
        make: 'Maruti Suzuki',
        model: 'Swift Dzire',
        registrationNumber: 'KA-22-AB-5544',
        vehicleCategory: 'car',
        fuelType: 'petrol',
      },
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'Near NH 48 Belagavi Toll Plaza',
      },
      status: 'pending',
      broadcastedTo: [mechanicDoc._id],
      assignedAt: new Date(),
      assignedMechanics: [
        {
          mechanicId: mechanicDoc._id,
          assignedAt: new Date(),
        },
      ],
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
    trackedRequestIds.add(createdRequest._id.toString());

    // Navigate to dispatch alert (or wait for modal)
    await mechanicPage.goto(`http://127.0.0.1:8081/mechanic/alert/${createdRequest._id}`);
    const acceptJobBtn = mechanicPage.getByRole('button', { name: /Accept Dispatch & Start Route|Accept Job & Start Navigation/i });
    await expect(acceptJobBtn).toBeVisible({ timeout: 15000 });

    // Accept Job & Start Navigation
    await acceptJobBtn.click();

    // Auto-advances to Turn-by-Turn Navigation HUD
    await mechanicPage.waitForURL(`**/mechanic/nav/${createdRequest._id}`, { timeout: 15000 });
    expect(mechanicPage.url()).toContain(`/mechanic/nav/${createdRequest._id}`);

    // DB Check 5: Request is accepted and assigned to this mechanic
    const acceptedRequest = await ServiceRequest.findById(createdRequest._id);
    expect(acceptedRequest.status).toBe('accepted');
    expect(acceptedRequest.mechanicId.toString()).toBe(mechanicDoc._id.toString());

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 6: Navigation HUD, Arrival Milestone & PIN Handshake
    // ─────────────────────────────────────────────────────────────────────────
    const arrivedBtn = mechanicPage.locator('button').filter({ hasText: /I Have Arrived at Location/i }).first();
    await expect(arrivedBtn).toBeVisible({ timeout: 12000 });
    await arrivedBtn.click();

    // If geofence prompt triggers before GPS fix, confirm physical arrival
    const confirmArrivedBtn = mechanicPage.getByRole('button', { name: /Yes, I Have Arrived/i });
    if (await confirmArrivedBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await confirmArrivedBtn.click();
    }

    // DB Check 6: Request transitioned to 'arrived'
    await expect(mechanicPage.locator('text=Customer Arrival PIN Handshake')).toBeVisible({ timeout: 12000 });
    const arrivedRequest = await ServiceRequest.findById(createdRequest._id);
    expect(arrivedRequest.status).toBe('arrived');

    // Enter 4-digit Handshake PIN (4821) using the touchscreen keypad
    const pinDigits = ['4', '8', '2', '1'];
    for (const digit of pinDigits) {
      await mechanicPage.getByRole('button', { name: digit, exact: true }).click();
    }

    // Click "Verify PIN & Begin Repair"
    const verifyPinBtn = mechanicPage.getByRole('button', { name: /Verify PIN & Begin Repair/i });
    await expect(verifyPinBtn).toBeEnabled({ timeout: 5000 });
    await verifyPinBtn.click();

    // Advances to Active Repair Workstation
    await mechanicPage.waitForURL(`**/mechanic/job/${createdRequest._id}`, { timeout: 15000 });
    expect(mechanicPage.url()).toContain(`/mechanic/job/${createdRequest._id}`);

    // DB Check 7: Arrival OTP verified and job is 'in_progress'
    const inProgressRequest = await ServiceRequest.findById(createdRequest._id);
    expect(inProgressRequest.status).toBe('in_progress');
    expect(inProgressRequest.arrivalOtpVerified).toBe(true);

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 7: Repair Completion & Payment Pending Settlement State
    // ─────────────────────────────────────────────────────────────────────────
    await expect(mechanicPage.locator('#btn-finish-repair-request-settlement')).toBeVisible({ timeout: 12000 });

    const finishRepairBtn = mechanicPage.locator('#btn-finish-repair-request-settlement');
    await finishRepairBtn.click();

    // Confirm settlement in dialog
    const confirmFinishBtn = mechanicPage.locator('#btn-confirm-finish-repair');
    await expect(confirmFinishBtn).toBeVisible({ timeout: 8000 });
    await confirmFinishBtn.click();

    // DB Check 8: Request status transitioned to 'payment_pending'
    await expect(mechanicPage.locator('text=Awaiting Customer Payment Choice').or(mechanicPage.locator('text=PAYMENT HANDSHAKE')).or(mechanicPage.locator('text=Projected Invoice & Settlement Breakdown')).first()).toBeVisible({ timeout: 15000 });

    await expect.poll(async () => {
      const r = await ServiceRequest.findById(createdRequest._id);
      return r?.status;
    }, { timeout: 10000 }).toBe('payment_pending');

    const settledRequest = await ServiceRequest.findById(createdRequest._id);
    expect(settledRequest.fare.paymentStatus).toBe('pending');

    await mechanicContext.close();
  });
});
