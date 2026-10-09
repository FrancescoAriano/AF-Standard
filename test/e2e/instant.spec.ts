import { instant } from "@next/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { ready } from "./helpers";

// Le navigazioni del menu sono istantanee: sotto il lucchetto di `instant()` il router mostra solo ciò che ha già
// scaricato prima del clic, e la pagina nuova deve esserci intera. Ogni caso è un link e la sua pagina

const menu = (page: Page) => page.getByRole("navigation", { name: "Menu principale" });

/** La pagina di partenza, idratata: un clic prima caricherebbe la pagina nuova per intero, senza il router */
async function start(page: Page, url: string) {
  await page.goto(url);
  await ready(page);
}

/** Il clic sul link porta a `to`, col suo titolo, prima che il server risponda */
async function instantly(page: Page, link: Locator, to: string, title: string) {
  await instant(page, async () => {
    await link.click();
    await page.waitForURL(to);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  });
}

test("dalla home, Blog del menu", async ({ page }) => {
  await start(page, "/");
  await instantly(page, menu(page).getByRole("link", { name: "Blog" }), "/blog/", "Articoli");
});

test("dal blog, Contatti del menu", async ({ page }) => {
  await start(page, "/blog/");
  await instantly(page, menu(page).getByRole("link", { name: "Contatti" }), "/contatti/", "Parliamo del vostro lavoro");
});

test("da Contatti, il nome del sito verso la home", async ({ page }) => {
  await start(page, "/contatti/");
  const name = page.getByRole("banner").getByRole("link", { name: "Demo", exact: true });
  await instantly(page, name, "/", "Consulenza, progettazione e assistenza");
});

test("dal blog, un filtro delle categorie", async ({ page }) => {
  await start(page, "/blog/");
  const filter = page.getByRole("navigation", { name: "Categorie" }).getByRole("link", { name: "Eventi" });
  await instantly(page, filter, "/category/eventi/", "Eventi");
});

test.describe("sotto lg", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("dalla home, Blog del menu mobile", async ({ page }) => {
    await start(page, "/");
    await page.getByRole("button", { name: "Apri il menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Menu principale" });
    await instantly(page, dialog.getByRole("link", { name: "Blog" }), "/blog/", "Articoli");
  });
});
