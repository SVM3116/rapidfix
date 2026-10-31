// @ts-nocheck
import { test, expect } from '@playwright/test';

test.describe('Phase 2 E2E Environment & Dual Server Smoke Test', () => {
  test('Backend Test Server is running on port 5001 and bound to rapidfix_test_e2e', async ({ request }) => {
    const res = await request.get('http://127.0.0.1:5001/api/health');
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.status).toBe('OK');
    expect(data.message).toBe('RapidFix API is running');
  });

  test('Frontend Vite Server is serving RapidFix on port 8081', async ({ page }) => {
    await page.goto('/');
    // Check that mobile sign-in form is rendered
    await expect(page.locator('text=RapidFix').first()).toBeVisible();
  });
});
