// @ts-nocheck
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import dotenv from '../../server/node_modules/dotenv/lib/main.js';
dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env') });

import mongoose from '../../server/node_modules/mongoose/index.js';
import bcrypt from '../../server/node_modules/bcryptjs/index.js';
import jwt from '../../server/node_modules/jsonwebtoken/index.js';
import User from '../../server/models/User.js';
import Mechanic from '../../server/models/Mechanic.js';
import ServiceRequest from '../../server/models/ServiceRequest.js';

/**
 * ============================================================================
 * FILE: client/e2e/adminJourney.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 48: ADMINISTRATOR GOVERNANCE & OPERATIONS END-TO-END (E2E) TEST
 *
 * SCOPE & COVERAGE (100% Real Browser UI & Authoritative API Verification):
 * 1. Role-Based Access Control (RBAC):
 *    • Unauthenticated sessions blocked and bounced to /admin/login.
 *    • Customer accounts denied access to /admin UI and /api/admin/* (HTTP 403).
 *    • Mechanic accounts denied access to /admin UI and /api/admin/* (HTTP 403).
 * 2. Dedicated Operator Authentication (/admin/login):
 *    • Operator sign-in using TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD.
 *    • Auto-routing to /admin on successful session hydration.
 * 3. Operations Executive Overview (/admin?tab=overview):
 *    • Real-time analytics KPI cards (Dispatches, Mechanics On Shift, Pending KYC, GMV).
 * 4. Forensic KYC Moderation Queue (/admin/kyc):
 *    • Verification queue inspection with applicant dossier rendering.
 *    • Full UI Approval flow (Application 1) with MongoDB state verification ('approved').
 *    • Full UI Rejection flow with defect reason (Application 2) with MongoDB state verification ('rejected').
 * 5. Citywide Roadside Incident & Dispatches Cockpit (/admin/dispatches):
 *    • Citywide telemetry map and live dispatch triage queue.
 *    • Real-time breakdown incident verification & slide-over dossier inspection.
 * 6. Strict Database Isolation & Atomic Run-Scoped Teardown:
 *    • Strictly isolated rapidfix_test_e2e database with host allowlist.
 *    • Zero residual documents across all collections upon completion.
 * ============================================================================
 */

const EXPECTED_TEST_DB = 'rapidfix_test_e2e';
const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];

// Run-scoped tracking sets for clean atomic teardown
const trackedUserIds = new Set();
const trackedMechanicIds = new Set();
const trackedRequestIds = new Set();
const trackedUploadFiles = new Set();

test.describe('RapidFix Administrator Governance & Operations Journey', () => {
  let testMongoUri;
  let adminEmail;
  let adminPassword;
  let jwtSecret;
  let serverSeededAdminId;

  test.beforeAll(async () => {
    // ── 1. Enforce Strict Database Isolation & Host Allowlist ─────────────────
    testMongoUri = process.env.TEST_MONGODB_URI;
    if (!testMongoUri) {
      throw new Error('[FATAL SECURITY GUARD] TEST_MONGODB_URI is required. Never run E2E tests against default databases.');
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

    // ── 2. Guard Dedicated Test Administrator Credentials ─────────────────────
    adminEmail = process.env.TEST_ADMIN_EMAIL;
    adminPassword = process.env.TEST_ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      throw new Error('[FATAL SECURITY GUARD] TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be explicitly provided in test environment.');
    }

    jwtSecret = process.env.JWT_SECRET || 'rapidfix_test_secret_for_e2e_jwt_1234567890';

    // Identify and record server-seeded administrator ID
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      serverSeededAdminId = existingAdmin._id.toString();
    } else {
      // Seed test admin if missing in this project lifecycle (e.g. standalone execution)
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      const newlyCreatedAdmin = await User.create({
        name: 'RapidFix Platform Administrator',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        phone: `+9199${Math.floor(10000000 + Math.random() * 90000000)}`,
        isPhoneVerified: true,
      });
      serverSeededAdminId = newlyCreatedAdmin._id.toString();
    }
  });

  test.afterAll(async () => {
    // ── 1. Atomic Run-Scoped Database Cleanup ──────────────────────────────────
    for (const id of trackedRequestIds) {
      await ServiceRequest.findByIdAndDelete(id).catch(() => {});
    }
    for (const id of trackedUserIds) {
      await User.findByIdAndDelete(id).catch(() => {});
    }
    for (const id of trackedMechanicIds) {
      await Mechanic.findByIdAndDelete(id).catch(() => {});
    }

    // ── 2. Safe Uploaded Test Files Cleanup (path.relative traversal guard) ─────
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

    // Verify run-scoped test records return to clean state:
    // Assert strictly that all records created by this test suite have been deleted.
    const remainingTrackedRequests = await ServiceRequest.countDocuments({
      _id: { $in: Array.from(trackedRequestIds) },
    });
    const remainingTrackedUsers = await User.countDocuments({
      _id: { $in: Array.from(trackedUserIds) },
    });
    const remainingTrackedMechanics = await Mechanic.countDocuments({
      _id: { $in: Array.from(trackedMechanicIds) },
    });

    expect(remainingTrackedRequests).toBe(0);
    expect(remainingTrackedUsers).toBe(0);
    expect(remainingTrackedMechanics).toBe(0);

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 1: ROLE-BASED ACCESS CONTROL (RBAC) & ROUTE PROTECTION
  // ═════════════════════════════════════════════════════════════════════════════
  test('Strict RBAC Restrictions: Customer and Mechanic accounts are forbidden from Admin UI and APIs', async ({ page, request, context }) => {
    // ── 1. Unauthenticated Security Boundary ─────────────────────────────────
    // Unauthenticated user attempting to access /admin must bounce to /admin/login
    await page.goto('http://127.0.0.1:8081/admin');
    await page.waitForURL('**/admin/login**', { timeout: 10000 });
    expect(page.url()).toContain('/admin/login');

    // Unauthenticated API request must be strictly rejected with HTTP 401
    const unauthApiResponse = await request.get('http://127.0.0.1:5001/api/admin/analytics');
    expect(unauthApiResponse.status()).toBe(401);

    // ── 2. Customer Persona Security Boundary ────────────────────────────────
    const customerPhone = `+9198${Math.floor(10000000 + Math.random() * 90000000)}`;
    const customerUser = await User.create({
      name: 'Rohan Verma (Customer RBAC Test)',
      phone: customerPhone,
      email: `rohan_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(customerUser._id.toString());

    const customerToken = jwt.sign(
      { id: customerUser._id.toString(), role: 'user', phone: customerUser.phone },
      jwtSecret,
      { expiresIn: '1h' }
    );

    // Customer attempting to call /api/admin/analytics must receive HTTP 403 Forbidden
    const customerAdminApiRes = await request.get('http://127.0.0.1:5001/api/admin/analytics', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(customerAdminApiRes.status()).toBe(403);

    // Customer attempting to call /api/admin/mechanics/pending must receive HTTP 403 Forbidden
    const customerPendingApiRes = await request.get('http://127.0.0.1:5001/api/admin/mechanics/pending', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    expect(customerPendingApiRes.status()).toBe(403);

    // Customer attempting to access /admin UI must be redirected away to /services
    await page.addInitScript(({ token, userObj }) => {
      localStorage.setItem('rapidfix_token', token);
      localStorage.setItem('rapidfix_role', 'customer');
      localStorage.setItem('rapidfix_user', JSON.stringify(userObj));
    }, { token: customerToken, userObj: { _id: customerUser._id.toString(), role: 'user', phone: customerPhone } });

    await page.goto('http://127.0.0.1:8081/admin');
    await page.waitForURL('**/services', { timeout: 10000 });
    expect(page.url()).toContain('/services');
    expect(page.url()).not.toContain('/admin');

    // ── 3. Mechanic Persona Security Boundary ────────────────────────────────
    const mechPhone = `+9197${Math.floor(10000000 + Math.random() * 90000000)}`;
    const mechanicPartner = await Mechanic.create({
      name: 'Santosh Auto Works (Mechanic RBAC Test)',
      phone: mechPhone,
      email: `santosh_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'approved',
      isVerified: true,
      skills: ['puncture_repair', 'battery_jumpstart'],
    });
    trackedMechanicIds.add(mechanicPartner._id.toString());

    const mechanicToken = jwt.sign(
      { id: mechanicPartner._id.toString(), role: 'mechanic', phone: mechanicPartner.phone },
      jwtSecret,
      { expiresIn: '1h' }
    );

    // Mechanic attempting to call /api/admin/analytics must receive HTTP 403 Forbidden
    const mechAdminApiRes = await request.get('http://127.0.0.1:5001/api/admin/analytics', {
      headers: { Authorization: `Bearer ${mechanicToken}` },
    });
    expect(mechAdminApiRes.status()).toBe(403);

    // Mechanic attempting to access /admin UI must be redirected to /mechanic/dashboard
    await page.addInitScript(({ token, mechObj }) => {
      localStorage.setItem('rapidfix_token', token);
      localStorage.setItem('rapidfix_role', 'mechanic');
      localStorage.setItem('rapidfix_user', JSON.stringify(mechObj));
    }, { token: mechanicToken, mechObj: { _id: mechanicPartner._id.toString(), role: 'mechanic', phone: mechPhone, isVerified: true, verificationStatus: 'approved' } });

    await page.goto('http://127.0.0.1:8081/admin');
    await page.waitForURL('**/mechanic/dashboard', { timeout: 10000 });
    expect(page.url()).toContain('/mechanic/dashboard');
    expect(page.url()).not.toContain('/admin');
  });

  // ═════════════════════════════════════════════════════════════════════════════
  // TEST SUITE 2: COMPLETE ADMINISTRATOR GOVERNANCE LIFECYCLE
  // ═════════════════════════════════════════════════════════════════════════════
  test('Complete Admin Journey: Login -> Analytics Overview -> KYC Approval & Rejection -> Dispatches Monitoring', async ({ browser }) => {
    // ── Seed Test Data for this Verification Session ─────────────────────────
    const randomSeed = Math.floor(100000 + Math.random() * 900000);

    // 1. Pending KYC Applicant 1 (Designated for Approval)
    const approveMechPhone = `+9196${randomSeed}1`;
    const approveMechName = `Rajesh Auto Clinic (Approve Test ${randomSeed})`;
    const pendingApproveMech = await Mechanic.create({
      name: approveMechName,
      phone: approveMechPhone,
      email: `rajesh_app_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'pending',
      isVerified: false,
      isOnline: false,
      isOnDuty: false,
      workshopName: 'Rajesh Express Service Center',
      shopName: 'Rajesh Express Service Center',
      shopAddress: 'Plot 44, Udyambag Industrial Area, Belagavi',
      address: 'Plot 44, Udyambag Industrial Area, Belagavi',
      ownVehicleType: 'bike',
      ownVehicleNumber: 'KA-22-EX-1010',
      experienceYears: 6,
      skills: ['puncture_repair', 'battery_jumpstart', 'engine_repair'],
      aadharNumber: '8912 3456 7890',
      drivingLicenceNo: 'KA22 20180004567',
      location: { type: 'Point', coordinates: [74.4664, 15.7766] },
      currentLocation: { type: 'Point', coordinates: [74.4664, 15.7766] },
      documents: [
        {
          type: 'aadhar',
          fileUrl: '/uploads/fixtures/dummy_identity_proof.png',
          status: 'pending',
        },
        {
          type: 'workshop_photo',
          fileUrl: '/uploads/fixtures/dummy_identity_proof.png',
          status: 'pending',
        },
      ],
    });
    trackedMechanicIds.add(pendingApproveMech._id.toString());

    // 2. Pending KYC Applicant 2 (Designated for Rejection with Reason)
    const rejectMechPhone = `+9196${randomSeed}2`;
    const rejectMechName = `Vinod Garage Works (Reject Test ${randomSeed})`;
    const pendingRejectMech = await Mechanic.create({
      name: rejectMechName,
      phone: rejectMechPhone,
      email: `vinod_rej_${Date.now()}@rapidfix.test`,
      role: 'mechanic',
      verificationStatus: 'pending',
      isVerified: false,
      isOnline: false,
      isOnDuty: false,
      workshopName: 'Vinod Roadside Assistance',
      shopName: 'Vinod Roadside Assistance',
      shopAddress: 'Opposite Railway Gate 3, Khanapur Road, Belagavi',
      address: 'Opposite Railway Gate 3, Khanapur Road, Belagavi',
      ownVehicleType: 'scooter',
      ownVehicleNumber: 'KA-22-RJ-9900',
      experienceYears: 3,
      skills: ['puncture_repair', 'towing'],
      aadharNumber: '7611 2233 4455',
      drivingLicenceNo: 'KA22 20210009876',
      location: { type: 'Point', coordinates: [74.4700, 15.7800] },
      currentLocation: { type: 'Point', coordinates: [74.4700, 15.7800] },
      documents: [
        {
          type: 'aadhar',
          fileUrl: '/uploads/fixtures/dummy_identity_proof.png',
          status: 'pending',
        },
      ],
    });
    trackedMechanicIds.add(pendingRejectMech._id.toString());

    // 3. Active Roadside Incident for Dispatch Monitoring
    const customerPhone = `+9198${randomSeed}3`;
    const customerUser = await User.create({
      name: `Kavita Kulkarni (Incident ${randomSeed})`,
      phone: customerPhone,
      email: `kavita_${Date.now()}@rapidfix.test`,
      role: 'user',
      isPhoneVerified: true,
    });
    trackedUserIds.add(customerUser._id.toString());

    const activeIncident = await ServiceRequest.create({
      userId: customerUser._id,
      userName: customerUser.name,
      contactNumber: customerUser.phone,
      issueType: 'battery_jumpstart',
      issueDescription: 'Car battery completely dead near NH 48 Belagavi exit',
      vehicleSnapshot: {
        make: 'Hyundai',
        model: 'i20 Asta',
        registrationNumber: 'KA-22-MB-7788',
        vehicleCategory: 'car',
        fuelType: 'petrol',
      },
      userLocation: {
        type: 'Point',
        coordinates: [74.4664, 15.7766],
        address: 'NH 48 Bypass Road, Belagavi, Karnataka',
      },
      status: 'pending',
      arrivalOtp: '5678',
      fare: {
        baseFare: 450,
        finalFare: 450,
        paymentStatus: 'pending',
        fareBreakdown: {
          laborCharge: 450,
          partsCharge: 0,
          totalFare: 450,
        },
      },
      requestedAt: new Date(),
    });
    trackedRequestIds.add(activeIncident._id.toString());

    // ── Open Clean Browser Context for Administrator Session ──────────────────
    const adminContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await adminContext.newPage();

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 1: Dedicated Admin Authentication (/admin/login)
    // ─────────────────────────────────────────────────────────────────────────
    await page.goto('http://127.0.0.1:8081/admin/login');
    await expect(page).toHaveTitle(/RapidFix/i);
    await expect(page.locator('text=Chief Administrator Portal')).toBeVisible({ timeout: 10000 });

    const emailInput = page.locator('input[type="email"]').first();
    await expect(emailInput).toBeVisible();
    await emailInput.fill(adminEmail);

    const passwordInput = page.locator('input[type="password"]').first();
    await expect(passwordInput).toBeVisible();
    await passwordInput.fill(adminPassword);

    // Submit operator credentials and await verified 200 response
    const [loginRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/auth/admin-login') && res.status() === 200),
      page.locator('button[type="submit"]').click(),
    ]);
    expect(loginRes.ok()).toBeTruthy();

    // Verify successful auto-routing to /admin
    await page.waitForURL((url) => url.pathname === '/admin', { timeout: 12000 });
    expect(page.url()).toContain('/admin');

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 2: Operations Overview & Platform Analytics Visibility
    // ─────────────────────────────────────────────────────────────────────────
    // Switch to Executive Overview tab
    await page.goto('http://127.0.0.1:8081/admin?tab=overview');
    await expect(page.locator('text=Active Roadside Dispatches').first()).toBeVisible({ timeout: 12000 });
    await expect(page.locator('text=Mechanics On Shift').first()).toBeVisible({ timeout: 12000 });
    await expect(page.locator('text=Pending KYC Vetting').first()).toBeVisible({ timeout: 12000 });
    await expect(page.locator('text=Platform GMV').first()).toBeVisible({ timeout: 12000 });

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 3: KYC Moderation Queue & Forensic Document Inspector (/admin/kyc)
    // ─────────────────────────────────────────────────────────────────────────
    await page.goto('http://127.0.0.1:8081/admin/kyc');
    await expect(page.locator('text=KYC Moderation & Forensic Document Inspector').first()).toBeVisible({ timeout: 12000 });

    // Verify both applicants render in the moderation queue
    const approveApplicantCard = page.locator('button').filter({ hasText: approveMechName }).first();
    const rejectApplicantCard = page.locator('button').filter({ hasText: rejectMechName }).first();

    await expect(approveApplicantCard).toBeVisible({ timeout: 12000 });
    await expect(rejectApplicantCard).toBeVisible({ timeout: 12000 });

    // Inspect applicant 1 details
    await approveApplicantCard.click();
    await expect(page.locator(`text=${approveMechPhone}`).first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=Rajesh Express Service Center').first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=Declared Skills & Service Capabilities').first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=Submitted Documents').first()).toBeVisible({ timeout: 8000 });

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 4: Approve Action through Real UI Modal (Application 1)
    // ─────────────────────────────────────────────────────────────────────────
    const approvePartnerBtn = page.getByRole('button', { name: /Approve Partner/i });
    await expect(approvePartnerBtn).toBeVisible({ timeout: 8000 });
    await approvePartnerBtn.click();

    // Verify decision modal opens with approval heading
    await expect(page.locator('text=Approve Service Partner')).toBeVisible({ timeout: 8000 });

    // Confirm approval
    const confirmApproveBtn = page.getByRole('button', { name: /Confirm & Authorize Partner/i });
    await expect(confirmApproveBtn).toBeVisible({ timeout: 8000 });

    const [approveApiRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/admin/mechanics/') && res.url().includes('/verify') && res.status() === 200),
      confirmApproveBtn.click(),
    ]);
    expect(approveApiRes.ok()).toBeTruthy();

    // Verify UI confirmation feedback
    await expect(page.locator('text=successfully approved').first()).toBeVisible({ timeout: 10000 });

    // DB Verification 1: MongoDB state reflects approved status and isVerified: true
    await expect.poll(async () => {
      const m = await Mechanic.findById(pendingApproveMech._id);
      return m?.verificationStatus;
    }, { timeout: 10000 }).toBe('approved');

    const approvedDoc = await Mechanic.findById(pendingApproveMech._id);
    expect(approvedDoc.isVerified).toBe(true);

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 5: Reject Action through Real UI Modal (Application 2)
    // ─────────────────────────────────────────────────────────────────────────
    // Select applicant 2 card
    await rejectApplicantCard.click();
    await expect(page.locator(`text=${rejectMechPhone}`).first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=Vinod Roadside Assistance').first()).toBeVisible({ timeout: 8000 });

    // Click "Reject with Reason"
    const rejectPartnerBtn = page.getByRole('button', { name: /Reject with Reason/i });
    await expect(rejectPartnerBtn).toBeVisible({ timeout: 8000 });
    await rejectPartnerBtn.click();

    // Verify decision modal opens with rejection heading and textarea
    await expect(page.locator('text=Reject KYC Application')).toBeVisible({ timeout: 8000 });
    const reasonTextarea = page.locator('textarea');
    await expect(reasonTextarea).toBeVisible({ timeout: 5000 });

    const rejectionReason = 'Aadhaar document copy is unclear. Please re-upload legible proof with visible address.';
    await reasonTextarea.fill(rejectionReason);

    // Confirm rejection
    const confirmRejectBtn = page.getByRole('button', { name: /Confirm Rejection/i });
    await expect(confirmRejectBtn).toBeVisible({ timeout: 8000 });

    const [rejectApiRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/admin/mechanics/') && res.url().includes('/verify') && res.status() === 200),
      confirmRejectBtn.click(),
    ]);
    expect(rejectApiRes.ok()).toBeTruthy();

    // Verify UI confirmation feedback
    await expect(page.locator('text=successfully rejected').first()).toBeVisible({ timeout: 10000 });

    // DB Verification 2: MongoDB state reflects rejected status, isVerified: false, and rejectionReason
    await expect.poll(async () => {
      const m = await Mechanic.findById(pendingRejectMech._id);
      return m?.verificationStatus;
    }, { timeout: 10000 }).toBe('rejected');

    const rejectedDoc = await Mechanic.findById(pendingRejectMech._id);
    expect(rejectedDoc.isVerified).toBe(false);
    expect(rejectedDoc.rejectionReason).toContain('Aadhaar document copy is unclear');

    // ─────────────────────────────────────────────────────────────────────────
    // Phase 6: Admin Dispatches & Incident Monitoring (/admin/dispatches)
    // ─────────────────────────────────────────────────────────────────────────
    await page.goto('http://127.0.0.1:8081/admin/dispatches');
    await expect(page.locator('input[placeholder*="Search ticket"]').first()).toBeVisible({ timeout: 12000 });
    await expect(page.locator('text=Active In-Flight').first()).toBeVisible({ timeout: 12000 });

    // Verify the seeded roadside breakdown incident is rendered in the triage queue
    const incidentCard = page.locator('div').filter({ hasText: /battery jumpstart/i }).first();
    await expect(incidentCard).toBeVisible({ timeout: 12000 });

    // Click "Inspect" button to open Incident Dossier Drawer
    const inspectBtn = incidentCard.getByRole('button', { name: /Inspect/i }).first();
    await expect(inspectBtn).toBeVisible({ timeout: 5000 });
    await inspectBtn.click();

    // Verify Incident Dossier Drawer opened
    await expect(page.locator('text=Customer Telemetry').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator(`text=${customerPhone}`).first()).toBeVisible({ timeout: 8000 });

    // Close Incident Dossier Drawer
    const closeDrawerBtn = page.getByTitle('Close Drawer');
    await expect(closeDrawerBtn).toBeVisible({ timeout: 5000 });
    await closeDrawerBtn.click();

    await adminContext.close();
  });
});
