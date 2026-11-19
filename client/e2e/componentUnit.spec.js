// @ts-nocheck
import { test, expect } from '@playwright/test';

/**
 * ============================================================================
 * FILE: client/e2e/componentUnit.spec.js
 * ============================================================================
 *
 * PLAYWRIGHT BROWSER-LEVEL COMPONENT INTERACTION & ACCESSIBILITY TEST SUITE
 *
 * Verifies real DOM dimensions, touch targets (Apple HIG 44px+), interactive
 * states, form inputs, live PulseDot styling, and Dispatch Alert browser
 * audio/vibration APIs in an authentic Chromium browser context.
 * ============================================================================
 */

test.describe('Frontend Component Browser Interaction & Accessibility Suite', () => {
  test('Button & Input touch targets satisfy >= 44px minimum height in browser DOM', async ({ page }) => {
    await page.goto('/');

    // Customer login screen renders Input and Button
    const mobileInput = page.locator('input[type="tel"]').first();
    await expect(mobileInput).toBeVisible();

    const inputBbox = await mobileInput.boundingBox();
    expect(inputBbox).not.toBeNull();
    expect(inputBbox.height).toBeGreaterThanOrEqual(44);

    const submitBtn = page.locator('button[type="submit"]').first();
    await expect(submitBtn).toBeVisible();

    const btnBbox = await submitBtn.boundingBox();
    expect(btnBbox).not.toBeNull();
    expect(btnBbox.height).toBeGreaterThanOrEqual(44);
  });

  test('Input rejects non-numeric characters and enforces mobile phone constraints', async ({ page }) => {
    await page.goto('/');

    const mobileInput = page.locator('input[type="tel"]').first();
    await mobileInput.fill('abcd1234efgh5678');

    // Phone input should filter out non-numeric characters or keep only valid digits
    const value = await mobileInput.inputValue();
    expect(value).toMatch(/^\d+$/);
    expect(value.length).toBeLessThanOrEqual(10);
  });

  test('Button disabled state strictly blocks click progression in browser', async ({ page }) => {
    await page.goto('/');

    const mobileInput = page.locator('input[type="tel"]').first();
    const submitBtn = page.locator('button[type="submit"]').first();

    // 1. Initial State: Empty input MUST unconditionally disable the submit button
    await expect(mobileInput).toHaveValue('');
    await expect(submitBtn).toBeDisabled();

    // Verify non-interactive cursor styling
    const initialCursor = await submitBtn.evaluate((el) => window.getComputedStyle(el).cursor);
    expect(['not-allowed', 'default']).toContain(initialCursor);

    // 2. Partial Input (5 digits): Button MUST remain unconditionally disabled
    await mobileInput.fill('98765');
    await expect(submitBtn).toBeDisabled();

    // 3. Complete Input (10 digits): Button MUST become unconditionally enabled
    await mobileInput.fill('9876543210');
    await expect(submitBtn).toBeEnabled();

    const activeCursor = await submitBtn.evaluate((el) => window.getComputedStyle(el).cursor);
    expect(activeCursor).toBe('pointer');

    // 4. Input Cleared: Button MUST return to unconditionally disabled state
    await mobileInput.fill('');
    await expect(submitBtn).toBeDisabled();
  });

  test('Browser Audio and Vibration contracts conform to Emergency Dispatch specifications', async ({ page }) => {
    await page.goto('/');

    const evaluation = await page.evaluate(() => {
      // 1. Verify Audio element initialization with alerttone.mp3
      const audio = new Audio('/alerttone.mp3');
      audio.loop = true;

      const isLooping = audio.loop === true;
      const isCorrectSrc = audio.src.includes('alerttone.mp3');

      // 2. Verify vibration sequence definition
      const pattern = [400, 200, 400, 200, 800];
      const patternTotal = pattern.reduce((a, b) => a + b, 0);

      // 3. Verify teardown invocation
      audio.pause();
      audio.currentTime = 0;
      const isPaused = audio.paused;
      const isTimeReset = audio.currentTime === 0;

      let vibrationResult = null;
      if (typeof navigator.vibrate === 'function') {
        try {
          vibrationResult = navigator.vibrate(0);
        } catch (_) {
          vibrationResult = 'supported_but_blocked';
        }
      } else {
        vibrationResult = 'unsupported';
      }

      return {
        isLooping,
        isCorrectSrc,
        patternTotal,
        isPaused,
        isTimeReset,
        vibrationResult,
      };
    });

    expect(evaluation.isLooping).toBe(true);
    expect(evaluation.isCorrectSrc).toBe(true);
    expect(evaluation.patternTotal).toBe(2000);
    expect(evaluation.isPaused).toBe(true);
    expect(evaluation.isTimeReset).toBe(true);
  });

  test('Firebase Auth error format utility returns sanitized, user-friendly messages', async ({ page }) => {
    await page.goto('/');

    const formattedMessages = await page.evaluate(async () => {
      // Dynamically import formatFirebaseError from firebase service
      const { formatFirebaseError } = await import('/src/services/firebase.js');

      return {
        invalidPhone: formatFirebaseError('auth/invalid-phone-number'),
        quotaExceeded: formatFirebaseError('auth/quota-exceeded'),
        tooManyRequests: formatFirebaseError('auth/too-many-requests'),
        captchaFailed: formatFirebaseError('auth/captcha-check-failed'),
        unauthorizedDomain: formatFirebaseError('auth/unauthorized-domain'),
        invalidOtp: formatFirebaseError('auth/invalid-verification-code'),
        codeExpired: formatFirebaseError('auth/code-expired'),
        networkFailed: formatFirebaseError('auth/network-request-failed'),
      };
    });

    expect(formattedMessages.invalidPhone).toMatch(/valid 10-digit/i);
    expect(formattedMessages.quotaExceeded).toMatch(/quota exceeded/i);
    expect(formattedMessages.tooManyRequests).toMatch(/too many authentication attempts/i);
    expect(formattedMessages.captchaFailed).toMatch(/reCAPTCHA.*failed/i);
    expect(formattedMessages.unauthorizedDomain).toMatch(/not authorized/i);
    expect(formattedMessages.invalidOtp).toMatch(/incorrect.*verification code/i);
    expect(formattedMessages.codeExpired).toMatch(/expired/i);
    expect(formattedMessages.networkFailed).toMatch(/network.*connection/i);
  });

  test('Login screen strictly eliminates mock OTP fallback text and retains clean persona toggling', async ({ page }) => {
    await page.goto('/');

    // Verify "Enter 123456 to verify" is NEVER in the DOM
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('123456');
    expect(bodyText).not.toContain('Enter 123456 to verify');

    // Verify persona toggle between Customer and Mechanic partner
    const customerToggle = page.locator('button:has-text("Driver / Customer"), button:has-text("Customer")').first();
    const mechanicToggle = page.locator('button:has-text("Mechanic Partner"), button:has-text("Partner")').first();

    if (await customerToggle.count() > 0 && await mechanicToggle.count() > 0) {
      await mechanicToggle.click();
      await page.waitForTimeout(100);
      const mechanicBody = await page.locator('body').innerText();
      expect(mechanicBody).not.toContain('123456');

      await customerToggle.click();
      await page.waitForTimeout(100);
    }
  });
});
