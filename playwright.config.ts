import { readFileSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

/** Fuori dalle porte di `npm run dev` (3000) e del CMS in locale (3001) */
const PORT = 3100;
const SMTP_PORT = 2525;

/**
 * I popup di `content/`, che si aprono alla prima visita e coprono la pagina: nei test sono già chiusi, come li ricorda
 * `src/components/popup.tsx`, tranne in `popup-marquee.spec.ts`, che li prova
 */
const popups: { id: string }[] = JSON.parse(readFileSync("content/popups.json", "utf8"));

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
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://localhost:${PORT}`,
          localStorage: popups.map(({ id }) => ({ name: `popup:${id}`, value: "closed" })),
        },
      ],
    },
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
        AF_CONSOLE_URL: "",
        // Il lucchetto di `instant()` per `instant.spec.ts`: senza, il test passerebbe senza provare niente
        EXPOSE_TESTING_API: "1",
        SMTP_URL: `smtp://127.0.0.1:${SMTP_PORT}`,
        MAIL_FROM: "Demo <sito@demo.example>",
      },
    },
  ],
});
