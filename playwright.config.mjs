import { defineConfig } from '@playwright/test';
export default defineConfig({
  reporter: [['list'], ['./e2e/catalog-reporter.mjs']],
  testDir: './e2e', workers: 2, timeout: 30000,
  use: { baseURL: 'http://localhost:3199', channel: process.env.KEYSEC_BROWSER_CHANNEL || 'chrome', viewport: {width:1440,height:900} },
  webServer: {command:'node node_modules/next/dist/bin/next start -p 3199',url:'http://localhost:3199',timeout:60000},
});
