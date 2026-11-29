import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PW_PORT || 41737);
const BASE_URL = `http://127.0.0.1:${PORT}`;

const BRAIN_DIR = 'C:/Users/user/.gemini/antigravity/brain/39d5c07b-359d-418a-9cd8-2c48abfb050d';
const OUTPUT_DIR = fs.existsSync(BRAIN_DIR)
  ? path.join(BRAIN_DIR, 'scratch', 'playwright-results')
  : path.join(os.tmpdir(), 'naruto-sasuke-playwright-results');

const CHROMIUM_GL_ARGS = process.platform === 'win32'
  ? [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ]
  : [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ];

export default defineConfig({
  testDir: './tests',
  testMatch: /e2e\.spec\.js$/,
  outputDir: OUTPUT_DIR,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 150_000,
  expect: {
    timeout: 15_000,
  },
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    headless: true,
    actionTimeout: 25_000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium-webgl',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
        launchOptions: {
          args: CHROMIUM_GL_ARGS,
        },
      },
    },
  ],
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
