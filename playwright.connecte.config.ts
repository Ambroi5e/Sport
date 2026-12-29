import { defineConfig } from "@playwright/test";

/**
 * Parcours connectés : de vrais comptes sur la stack Supabase locale (`supabase start`,
 * Docker), jamais sur la vraie base. Les e-mails sont lus dans Mailpit.
 */
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321";
const PUBLISHABLE_KEY = process.env.E2E_SUPABASE_PUBLISHABLE_KEY ?? "";

export default defineConfig({
  testDir: "e2e-connecte",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:3100", trace: "off", locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 375, height: 812 } },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100/connexion",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL: "http://localhost:3100", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
