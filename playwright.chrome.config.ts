import base from './playwright.config';
import { defineConfig, devices } from '@playwright/test';

// Local-only: run the suite in the installed Google Chrome when Playwright's own browsers aren't downloaded.
export default defineConfig({
  ...base,
  reporter: 'line',
  projects: [
    { name: 'Chrome desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'Chrome mobile', use: { ...devices['Pixel 5'], channel: 'chrome' } },
  ],
});
