import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

export default defineConfig({
  testDir: './tests',
  // Scripts temporales de exploración: no son pruebas.
  testIgnore: '**/_explora/**',
  // El portal de pruebas es lento en cargar la vista de ubicación (mapa + flota).
  timeout: 180_000,
  expect: { timeout: 15_000 },
  // Las pruebas comparten la misma cuenta y modifican sus datos: nunca en paralelo.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.SATRACK_URL_LOGIN ?? 'https://testloginwebportal.satrack.com',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    viewport: { width: 1600, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 900 } } }],
});
