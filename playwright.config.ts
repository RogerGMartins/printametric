// Own both servers: never reuse a developer's potentially stale build or fixture.
import { defineConfig } from '@playwright/test';

const productionURL = 'http://127.0.0.1:4273';
const developmentURL = 'http://127.0.0.1:5273';

export default defineConfig({
  testDir: './tests/browser',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // Avoid simultaneous CAD startups on shared CI runners.
  workers: process.env.CI ? 1 : 2,
  timeout: 30_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'production', testMatch: ['**/foundation.spec.ts', '**/wall-art-core.spec.ts', '**/wall-art-layouts.spec.ts', '**/wall-art-shape-surface.spec.ts','**/wall-art-projects.spec.ts','**/wall-art-frame.spec.ts','**/wall-art-print-kit.spec.ts','**/wall-art-assets.spec.ts','**/wall-art-integrations.spec.ts'], use: { baseURL: productionURL } },
    { name: 'development', testMatch: ['**/development.spec.ts', '**/wall-art-core.spec.ts', '**/wall-art-layouts.spec.ts', '**/wall-art-shape-surface.spec.ts','**/wall-art-projects.spec.ts','**/wall-art-frame.spec.ts','**/wall-art-print-kit.spec.ts','**/wall-art-assets.spec.ts','**/wall-art-integrations.spec.ts', '**/export-storage.spec.ts'], use: { baseURL: developmentURL } },
  ].map(project=>({...project,testMatch:[...project.testMatch,'**/wall-art-support.spec.ts']})),
  webServer: [
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 4273 --strictPort',
      url: productionURL,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5273 --strictPort',
      url: developmentURL,
      reuseExistingServer: false,
    },
  ],
});
