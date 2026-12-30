/**
 * @file   playwright.config.ts
 * @brief  Playwright for the kit's showcase: Chromium, the built showcase served by Vite's
 *         preview, the screens of the last run only.
 *
 * Responsibility: `pnpm showcase:test` builds the showcase, serves it on port 4317, and runs every
 *                 `showcase/*.spec.ts` (each spec's own header says what it proves), except
 *                 `fitGuarantee*.spec.ts`: those are long and run only where `SK_FIT_PROOF` is
 *                 set, the sweep workflow's `fit` job and nightly, never in a pull request's
 *                 `showcase` job. ./showcase/global-setup.ts deletes the previous run's screens
 *                 first, so they never pile up (DECISIONS K16); the folder is git-ignored and
 *                 never committed. CI runs it on every PR (job `showcase`) and keeps no screens.
 * Source:         seasonal-mini-games e2e/playwright.config.ts and .github/workflows/ci.yml (job
 *                 e2e) at 866df03, cut to one static page in Chromium.
 */
import { defineConfig, devices } from '@playwright/test';

import { RASTER_ARGS } from './src/testing/captureDeterminism.js';
import { SHOWCASE_ORIGIN } from './showcase/policy.js';

export default defineConfig({
  testDir: './showcase',
  testMatch: '*.spec.ts',
  testIgnore: process.env['SK_FIT_PROOF'] === undefined ? '**/fitGuarantee*.spec.ts' : [],
  globalSetup: './showcase/global-setup.ts',
  fullyParallel: true,
  forbidOnly: process.env['CI'] !== undefined,
  reporter: [['list']],
  use: { baseURL: SHOWCASE_ORIGIN },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // The project that takes the showcase's pictures (`showcase/takes.spec.ts`, where `SK_TAKE_OUT` is set):
    // Chromium with the raster flags every take has, so two takes are the same picture on any machine.
    {
      name: 'capture',
      testMatch: 'takes.spec.ts',
      use: { ...devices['Desktop Chrome'], launchOptions: { args: [...RASTER_ARGS] } },
    },
    // Firefox and WebKit only where `SK_BROWSERS=all` (the nightly `browsers.yml`): a pull request runs
    // Chromium alone, as the games' pull requests do.
    ...(process.env['SK_BROWSERS'] === 'all'
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
  webServer: {
    command: 'pnpm showcase:build && pnpm exec vite preview --config showcase/vite.config.ts',
    url: SHOWCASE_ORIGIN,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
