import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Two projects:
//  - node:    fast checks on token files (parsing, contrast maths).
//  - browser: real headless Chrome, because Shadow DOM, ElementInternals and
//             form association are exactly what jsdom/happy-dom fake least well.
// Playwright's bundled Chromium is not downloaded here, so the installed Chrome
// is used (override with PW_CHANNEL, e.g. PW_CHANNEL=chromium in CI).
const channel = process.env.PW_CHANNEL ?? 'chrome';

export default defineConfig({
  // Pre-bundle up front so Vite never reloads the browser mid-run.
  optimizeDeps: { include: ['lit', 'lit/directives/live.js', 'lit/directives/repeat.js'] },
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['tests/**/*.node.test.ts', 'src/**/*.node.test.ts'],
        },
      },
      {
        test: {
          name: 'browser',
          include: ['tests/**/*.browser.test.ts', 'src/**/*.browser.test.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              launchOptions: channel === 'chromium' ? {} : { channel },
            }),
            instances: [{ browser: 'chromium' }],
            screenshotFailures: false,
          },
        },
      },
    ],
  },
});
