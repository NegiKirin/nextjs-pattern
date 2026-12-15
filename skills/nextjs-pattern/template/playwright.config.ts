import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8000';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && python3 -m http.server 8000 --bind 127.0.0.1 --directory out',
    url: `${baseURL}/`,
    env: { NEXT_PUBLIC_APP_URL: baseURL },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
