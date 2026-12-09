// e2e against `vite preview` of a fresh build whose data copy is built from fixtures/2026: no test ever calls Cartola.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4191', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 911 } } }],
  webServer: { command: 'npm run snapshot:fixtures && npm run build && npm run preview', url: 'http://localhost:4191/', reuseExistingServer: !process.env.CI, timeout: 180_000 },
});
