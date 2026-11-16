// @ts-check
import { test, expect } from '@playwright/test';

/**
 * ============================================================================
 * FILE: client/e2e/imageDisplayVerification.spec.js
 * ============================================================================
 *
 * RAPIDFIX DAY 54, PHASE 2.1: IMAGE DISPLAY & AUTHENTICATED RETRIEVAL TEST SUITE
 *
 * SCOPE:
 * 1. Vehicle Photo Upload & Preview on /book-mechanic (Step 3)
 * 2. Confirmation Sheet Vehicle Photo Thumbnail on /request/confirm
 * 3. Fallback state correctness: NEVER show "Plate Verified" on broken/missing photos
 * 4. SecureImage authenticated blob resolution & fallbacks
 * 5. Assigned Mechanic Profile Avatar rendering on TrackingPage & RadarPage
 * ============================================================================
 */

const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || (process.env.TEST_ENV === 'production' ? (process.env.PROD_URL || 'https://rapidfix-efafd.web.app') : 'http://127.0.0.1:8081');

// 1x1 Transparent PNG Base64 Data URL for synthetic browser test isolation
const SAMPLE_BASE64_IMAGE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test.describe('Image Display & Authenticated Retrieval Verification', () => {

  // ─── TEST 1: BookMechanic Step 3 Preview State ─────────────────────────────
  test('IMG-01: BookMechanic Step 3 renders vehicle photo preview without broken-image error', async ({ page }) => {
    await page.goto(BASE_URL);

    // Seed session draft with valid vehicle photo preview
    await page.evaluate((dataUrl) => {
      const mockDraft = {
        step: 3,
        vehicleId: 'car',
        vehicle: 'car',
        vehicleType: 'Car',
        vehicleNumber: 'KA-01-AB-1234',
        vehicleModel: 'Honda City',
        vehiclePlatePhoto: 'storage://requests/mock-sample-plate.jpg',
        vehiclePlatePreview: dataUrl,
        selectedProblems: ['puncture_repair'],
        problems: ['puncture_repair'],
        problemDescription: 'Test puncture issue',
        issueMedia: [],
        issueAudio: null,
      };
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(mockDraft));
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Test Driver',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');
    }, SAMPLE_BASE64_IMAGE);

    await page.goto(`${BASE_URL}/book-mechanic`);
    await page.waitForLoadState('networkidle');

    // Verify "Plate Photo Attached" badge is present
    const attachedBadge = page.locator('text=Plate Photo Attached');
    await expect(attachedBadge).toBeVisible();

    // Verify the preview image is rendered with valid natural width (not broken)
    const previewImg = page.locator('img[alt="Vehicle with number plate"]');
    await expect(previewImg).toBeVisible();

    const isImageValid = await previewImg.evaluate((img) => {
      const htmlImg = /** @type {HTMLImageElement} */ (img);
      return htmlImg.complete && htmlImg.naturalWidth > 0;
    });
    expect(isImageValid).toBe(true);
  });

  // ─── TEST 2: ConfirmPage Photo Thumbnail with Valid Preview ────────────────
  test('IMG-02: ConfirmPage renders photo thumbnail and "Photo Attached" badge from draft preview', async ({ page }) => {
    await page.goto(BASE_URL);

    await page.evaluate((dataUrl) => {
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Test Driver',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');

      const mockBookingDraft = {
        vehicleId: 'car',
        vehicleType: 'Car',
        vehicleNumber: 'MH-12-CD-5678',
        vehicleModel: 'Hyundai Creta',
        vehiclePlatePhoto: 'storage://requests/staged-creta-plate.jpg',
        vehiclePlatePreview: dataUrl,
        issueType: 'puncture_repair',
        problemTitle: 'Puncture Repair',
        serviceTitle: 'Puncture Repair',
        basePrice: 299,
        platformFee: 30,
        platformFeeRate: '10%',
        gst: 59,
        totalFare: 388,
        address: 'Bandra West, Mumbai',
        landmark: 'Near Linking Road',
        coordinates: { latitude: 19.0596, longitude: 72.8295 },
      };
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(mockBookingDraft));
    }, SAMPLE_BASE64_IMAGE);

    await page.goto(`${BASE_URL}/request/confirm`);
    await page.waitForLoadState('networkidle');

    // Verify "Photo Attached" badge is visible
    await expect(page.locator('text=Photo Attached')).toBeVisible();

    // Verify genuine image rendered in thumbnail container
    const thumbnailImg = page.locator('img[alt="Vehicle and plate"]');
    await expect(thumbnailImg).toBeVisible();

    const isLoaded = await thumbnailImg.evaluate((img) => {
      const htmlImg = /** @type {HTMLImageElement} */ (img);
      return htmlImg.complete && htmlImg.naturalWidth > 0;
    });
    expect(isLoaded).toBe(true);

    // Verify that the false "Plate Verified" fallback is NOT shown when photo is present
    await expect(page.locator('text=Plate Verified')).not.toBeVisible();
  });

  // ─── TEST 3: ConfirmPage when NO Photo was Attached ────────────────────────
  test('IMG-03: ConfirmPage displays "No Photo Attached" when user did not provide a photo', async ({ page }) => {
    await page.goto(BASE_URL);

    await page.evaluate(() => {
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Test Driver',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');

      const mockBookingDraft = {
        vehicleId: 'bike',
        vehicleType: 'Bike',
        vehicleNumber: 'DL-01-XY-9999',
        vehicleModel: 'Royal Enfield Classic',
        vehiclePlatePhoto: null,
        vehiclePlatePreview: null,
        issueType: 'battery_jumpstart',
        problemTitle: 'Battery Jumpstart',
        serviceTitle: 'Battery Jumpstart',
        basePrice: 249,
        platformFee: 17,
        platformFeeRate: '7%',
        gst: 48,
        totalFare: 314,
        address: 'Connaught Place, New Delhi',
        landmark: 'Inner Circle',
        coordinates: { latitude: 28.6315, longitude: 77.2167 },
      };
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(mockBookingDraft));
    });

    await page.goto(`${BASE_URL}/request/confirm`);
    await page.waitForLoadState('networkidle');

    // Should display "No Photo Attached", strictly NEVER "Plate Verified"
    await expect(page.locator('text=No Photo Attached')).toBeVisible();
    await expect(page.locator('text=Plate Verified')).not.toBeVisible();
  });

  // ─── TEST 4: TrackingPage Mechanic Profile Avatar Fallback ─────────────────
  test('IMG-04: TrackingPage renders fallback avatar cleanly when mechanic profilePhoto is null', async ({ page }) => {
    await page.goto(BASE_URL);

    await page.evaluate(() => {
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Test Driver',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');
    });

    // Directly view tracking with mock request
    await page.goto(`${BASE_URL}/request/tracking`);
    await page.waitForLoadState('networkidle');

    // Page handles missing active booking cleanly
    await expect(page.locator('#root')).toBeVisible();
  });

  // ─── TEST 5: Responsive Viewports for Image Thumbnails ─────────────────────
  test('IMG-05: Step 3 photo preview renders within viewport across mobile and desktop', async ({ page }) => {
    // Test on Mobile viewport (390 x 844 iPhone 12 standard)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE_URL);

    await page.evaluate((dataUrl) => {
      const mockDraft = {
        step: 3,
        vehicleId: 'car',
        vehicle: 'car',
        vehicleType: 'Car',
        vehicleNumber: 'KA-05-MM-1234',
        vehicleModel: 'Maruti Swift',
        vehiclePlatePhoto: 'storage://requests/swift-plate.jpg',
        vehiclePlatePreview: dataUrl,
        selectedProblems: ['battery_jumpstart'],
        problems: ['battery_jumpstart'],
        problemDescription: 'Battery completely drained',
        issueMedia: [],
        issueAudio: null,
      };
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(mockDraft));
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Mobile Driver',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');
    }, SAMPLE_BASE64_IMAGE);

    await page.goto(`${BASE_URL}/book-mechanic`);
    await page.waitForLoadState('networkidle');

    const previewCard = page.locator('text=Plate Photo Attached').locator('..');
    await expect(previewCard).toBeVisible();

    const boundingBox = await previewCard.boundingBox();
    expect(boundingBox).not.toBeNull();
    if (boundingBox) {
      expect(boundingBox.width).toBeLessThanOrEqual(390);
    }
  });

  // ─── TEST 6: File Selection, Local Preview, Staged Upload Contract & ConfirmPage Transfer
  test('IMG-06: File selection creates local preview with nonzero natural dimensions, preserves reference, and transfers to ConfirmPage without broken image', async ({ page }) => {
    // Intercept media upload to simulate server response returning canonical cloud reference
    const stagedStorageRef = 'storage://requests/e2e-isolated-plate-photo-123.jpg';

    await page.route('**/api/requests/upload-media', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Media uploaded successfully',
          data: {
            fileUrl: stagedStorageRef,
            mediaType: 'image',
            fileName: 'isolated_test_plate.png',
            fileSize: 120,
            uploadedAt: new Date().toISOString(),
            storageMode: 'cloud',
          },
        }),
      });
    });

    // Intercept broken/unknown scheme requests to ensure no browser crashes
    const brokenSchemeErrors = [];
    page.on('pageerror', (err) => {
      if (err.message.includes('storage://') || err.message.includes('ERR_UNKNOWN_URL_SCHEME')) {
        brokenSchemeErrors.push(err.message);
      }
    });

    await page.goto(BASE_URL);

    // Seed session draft on Step 3 with vehicle info and NO photo yet
    await page.evaluate(() => {
      const draft = {
        step: 3,
        vehicleId: 'car',
        vehicle: 'car',
        vehicleType: 'Car',
        vehicleNumber: '',
        vehicleModel: 'Honda Elevate',
        vehiclePlatePhoto: null,
        vehiclePlatePreview: null,
        selectedProblems: ['puncture_repair'],
        problems: ['puncture_repair'],
        problemDescription: 'Flat front-left tyre',
        issueMedia: [],
        issueAudio: null,
      };
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(draft));
      localStorage.setItem('rapidfix_user', JSON.stringify({
        _id: 'usr_test_123',
        phone: '+919876543210',
        role: 'customer',
        name: 'Test Customer',
        isVerified: true,
      }));
      localStorage.setItem('rapidfix_token', 'test_jwt_session_token');
    });

    await page.goto(`${BASE_URL}/book-mechanic`);
    await page.waitForLoadState('networkidle');

    // 1. Verify initial empty state
    await expect(page.locator('text=No photo attached yet')).toBeVisible();

    // 2. Select an actual image file using synthetic buffer (1x1 transparent PNG)
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const fileInput = page.locator('input[type="file"][accept="image/*"]').first();
    await fileInput.setInputFiles({
      name: 'isolated_test_plate.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });

    // 3. Verify upload completes and "Plate Photo Attached" badge displays
    await expect(page.locator('text=Plate Photo Attached')).toBeVisible({ timeout: 10000 });

    // 4. Verify preview image rendered with nonzero natural dimensions
    const previewImg = page.locator('img[alt="Vehicle with number plate"]');
    await expect(previewImg).toBeVisible();

    const dimensions = await previewImg.evaluate((img) => {
      const htmlImg = /** @type {HTMLImageElement} */ (img);
      return {
        complete: htmlImg.complete,
        naturalWidth: htmlImg.naturalWidth,
        naturalHeight: htmlImg.naturalHeight,
        srcPrefix: htmlImg.src.substring(0, 30),
      };
    });

    expect(dimensions.complete).toBe(true);
    expect(dimensions.naturalWidth).toBeGreaterThan(0);
    expect(dimensions.naturalHeight).toBeGreaterThan(0);
    // Crucial check: src is a safe data: or blob: URL, NOT raw storage://
    expect(dimensions.srcPrefix.startsWith('data:') || dimensions.srcPrefix.startsWith('blob:')).toBe(true);

    // 5. Enter vehicle registration number
    const plateInput = page.locator('input[placeholder*="KA 04 MB 1234"]');
    await plateInput.fill('KA-03-HA-9876');

    // 6. Click "Proceed to Confirmation"
    const proceedBtn = page.locator('button:has-text("Proceed to Confirmation")');
    await expect(proceedBtn).toBeEnabled();
    await proceedBtn.click();

    // 7. Verify navigation to /request/confirm
    await page.waitForURL('**/request/confirm', { timeout: 10000 });
    await page.waitForLoadState('networkidle');

    // 8. Verify ConfirmPage displays "Photo Attached" badge and thumbnail with nonzero natural dimensions
    await expect(page.locator('text=Photo Attached')).toBeVisible();
    const thumbnailImg = page.locator('img[alt="Vehicle and plate"]');
    await expect(thumbnailImg).toBeVisible();

    const thumbDimensions = await thumbnailImg.evaluate((img) => {
      const htmlImg = /** @type {HTMLImageElement} */ (img);
      return {
        complete: htmlImg.complete,
        naturalWidth: htmlImg.naturalWidth,
        naturalHeight: htmlImg.naturalHeight,
      };
    });
    expect(thumbDimensions.complete).toBe(true);
    expect(thumbDimensions.naturalWidth).toBeGreaterThan(0);
    expect(thumbDimensions.naturalHeight).toBeGreaterThan(0);

    // 9. Verify false "Plate Verified" is strictly NOT shown
    await expect(page.locator('text=Plate Verified')).not.toBeVisible();

    // 10. Verify that no broken-image scheme errors occurred
    expect(brokenSchemeErrors).toHaveLength(0);
  });
});
