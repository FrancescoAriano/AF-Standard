import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { ready, tab } from "./helpers";

// Navigazione, lingue, 404 e accessibilità, sulle pagine di «Demo» in content/

test("il menu porta alle pagine e segna quella aperta", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  const menu = page.getByRole("navigation", { name: "Menu principale" });

  await menu.getByRole("link", { name: "Blog" }).click();
  await expect(page).toHaveURL("/blog/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Articoli");
  await expect(menu.getByRole("link", { name: "Blog" })).toHaveAttribute("aria-current", "page");

  await menu.getByRole("link", { name: "Contatti" }).click();
  await expect(page).toHaveURL("/contatti/");
  await expect(menu.getByRole("link", { name: "Blog" })).not.toHaveAttribute("aria-current");
});

test("un'altra lingua porta alla traduzione della pagina", async ({ page }) => {
  await page.goto("/contatti/");
  await page.getByRole("navigation", { name: "Altre lingue" }).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/contact/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let's talk about your work");
});

test("/it/ porta allo stesso indirizzo senza prefisso", async ({ page }) => {
  await page.goto("/it/blog/");
  await expect(page).toHaveURL("/blog/");
});

test("«Salta al contenuto» porta al contenuto della pagina", async ({ page, browserName }) => {
  await page.goto("/blog/");
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole("link", { name: "Salta al contenuto" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("un articolo dice dove sta", async ({ page }) => {
  await page.goto("/blog/come-lavoriamo/");
  const breadcrumb = page.getByRole("navigation", { name: "Percorso" });
  await expect(breadcrumb.getByRole("link")).toHaveText(["Home", "Articoli"]);
  await expect(breadcrumb.locator("[aria-current=page]")).toHaveText("Come lavoriamo");
});

test("«Mostra altri» porta gli articoli dopo i primi 12, col focus sul primo nuovo", async ({ page }) => {
  await page.goto("/blog/");
  // Prima dell'idratazione il bottone non ha ancora il suo gestore
  await ready(page);
  // Le schede sono i link col titolo dell'articolo
  const cards = page.getByRole("main").getByRole("link").filter({ has: page.getByRole("heading") });
  await expect(cards).toHaveCount(12);
  await page.getByRole("button", { name: "Mostra altri" }).click();
  await expect(cards).toHaveCount(13);
  await expect(cards.nth(12)).toBeFocused();
  await expect(page.getByRole("button", { name: "Mostra altri" })).toHaveCount(0);
});

test("un indirizzo che non c'è risponde 404, con la testata", async ({ page }) => {
  const response = await page.goto("/non-esiste/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Questa pagina non c'è" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menu principale" })).toBeVisible();
});

test("il blog scarica le pagine dei suoi link una volta sola", async ({ page }) => {
  // Con `optimisticRouting` di Next acceso il router chiede la stessa pagina all'infinito, centinaia di volte al
  // secondo (`next.config.ts`)
  const requests = new Map<string, number>();
  page.on("request", (request) => {
    const headers = request.headers();
    if (!headers.rsc) return;
    const key = `${new URL(request.url()).pathname} ${headers["next-router-segment-prefetch"]}`;
    requests.set(key, (requests.get(key) ?? 0) + 1);
  });
  await page.goto("/blog/");
  await ready(page);
  await page.waitForTimeout(2000);
  expect([...requests].filter(([, count]) => count > 1)).toEqual([]);
});

const PAGES = [
  "/",
  "/blog/",
  "/blog/come-lavoriamo/",
  "/blog/nuova-sede/",
  "/category/eventi/workshop/",
  "/contatti/",
  "/privacy/",
  "/en/",
];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`axe-core, in ${colorScheme === "light" ? "chiaro" : "scuro"}`, () => {
    // Con «riduci movimento» la pagina è già nel suo stato finale: niente a metà di un'entrata, e niente che aspetta
    // sotto lo schermo, trasparente, di arrivarci
    test.use({ colorScheme, reducedMotion: "reduce" });

    for (const path of PAGES) {
      test(`${path} non ha violazioni`, async ({ page }) => {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations).toEqual([]);
      });
    }
  });
}
