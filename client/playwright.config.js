// @ts-check
import { defineConfig, devices } from '@playwright/test';
import path from 'path';

/**
 * ============================================================================
 * FILE: client/playwright.config.js
 * ============================================================================
 *
 * Master Playwright Configuration for RapidFix End-to-End Testing.
 * Configures dual webServer lifecycle (Backend Test Server on 5001 & Frontend on 8081),
 * serial execution, and responsive viewport projects.
 * ============================================================================
 */
const rootDir = path.resolve(import.meta.dirname, '..');
const clientDir = import.meta.dirname;

const isProduction = process.env.TEST_ENV === 'production' || process.env.PLAYWRIGHT_TARGET === 'production';
const isLocalPreview = process.env.TEST_ENV === 'local_preview';
const targetBaseURL = isProduction
  ? (process.env.PROD_URL || 'https://rapidfix-efafd.web.app')
  : (process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://127.0.0.1:8081');

const testRunTimestamp = Date.now();
process.env.TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || `admin_e2e_${testRunTimestamp}@rapidfix.test`;
process.env.TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'TestAdmin@Secure2026!';

export default defineConfig({
  testDir: './e2e',
  // Strictly serial execution to eliminate race conditions in shared Socket.IO and DB states
  fullyParallel: false,
  workers: 1,
  // 60-second timeout per test to accommodate multi-step roadside lifecycle handshakes
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000,
  },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: './playwright-report' }]],

  use: {
    baseURL: targetBaseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'Desktop Chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'Mobile Chromium (PWA Default)',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'Desktop Firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'Desktop Edge',
      use: {
        ...devices['Desktop Edge'],
        channel: 'msedge',
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'Desktop WebKit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'Mobile Safari (iOS WebKit)',
      use: {
        ...devices['iPhone 13'],
      },
    },
  ],

  // Dual webServer configuration: boots isolated backend (5001) and frontend test server (8081) only during local testing
  webServer: (isProduction || isLocalPreview) ? undefined : [
    {
      command: 'node server/tests/e2eTestServer.js',
      cwd: rootDir,
      url: 'http://127.0.0.1:5001/api/health',
      reuseExistingServer: false,
      timeout: 30 * 1000,
      env: {
        TEST_MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/rapidfix_test_e2e',
        TEST_ADMIN_EMAIL: process.env.TEST_ADMIN_EMAIL || `admin_e2e_${Date.now()}@rapidfix.test`,
        TEST_ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD || 'TestAdmin@Secure2026!',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: 'npx vite --port 8081',
      cwd: clientDir,
      url: 'http://127.0.0.1:8081',
      reuseExistingServer: false,
      timeout: 30 * 1000,
      env: {
        VITE_API_URL: 'http://127.0.0.1:5001/api',
        VITE_SOCKET_URL: 'http://127.0.0.1:5001',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
