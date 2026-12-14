import { defineConfig } from '@playwright/test'
const chromiumLaunch = process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}
export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  workers: 3,
  retries: 0,
  reporter: 'list',
  use: {
    actionTimeout: 4500,
    baseURL: 'https://aster.test/',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'Chromium desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
        launchOptions: chromiumLaunch,
      },
    },
    {
      name: 'Chromium touch',
      use: {
        browserName: 'chromium',
        isMobile: true,
        hasTouch: true,
        viewport: { width: 393, height: 852 },
        launchOptions: chromiumLaunch,
      },
    },
    {
      name: 'WebKit desktop',
      use: { browserName: 'webkit', viewport: { width: 1366, height: 768 } },
    },
    {
      name: 'WebKit phone',
      use: {
        browserName: 'webkit',
        isMobile: true,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'WebKit tablet',
      use: {
        browserName: 'webkit',
        isMobile: true,
        hasTouch: true,
        viewport: { width: 820, height: 1180 },
      },
    },
  ],
})
