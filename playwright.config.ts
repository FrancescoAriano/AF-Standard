import { defineConfig, devices } from "@playwright/test";

/** Fuori dalle porte di `npm run dev` (3000) e del CMS in locale (3001) */
const PORT = 3100;
const SMTP_PORT = 2525;

/**
 * Il test nel browser, in Chromium, Firefox e WebKit, sulla build di produzione senza CMS, così gira anche nella CI. Le
 * email dei moduli vanno a un SMTP finto (`test/e2e/smtp.mts`)
 */
export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: [
    {
      command: `node test/e2e/smtp.mts ${SMTP_PORT}`,
      port: SMTP_PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npm start -- --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      // Vuota vale come assente anche col `.env` del CMS: la build e il server leggono content/
      env: {
        HELLOCMS_URL: "",
        SMTP_URL: `smtp://127.0.0.1:${SMTP_PORT}`,
        MAIL_FROM: "Demo <sito@demo.example>",
      },
    },
  ],
});
