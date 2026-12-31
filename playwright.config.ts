import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4173/moon-note/'

/** 测的是打包后的成品，安全策略和离线缓存都在里面 */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, locale: 'zh-CN', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: 'chrome', use: devices['Desktop Chrome'] },
    { name: 'iphone', use: devices['iPhone 14'] },
  ],
})
